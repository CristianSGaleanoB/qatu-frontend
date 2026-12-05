import { ROOT_CONTEXT, SpanKind, SpanStatusCode, trace } from '@opentelemetry/api';
import { ExportResultCode, W3CTraceContextPropagator } from '@opentelemetry/core';
import { JsonTraceSerializer } from '@opentelemetry/otlp-transformer';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { BatchSpanProcessor, TracerProvider } from '@opentelemetry/sdk-trace';

const configTimeout = 500;
const exportTimeout = 3000;
const requestMethods = new Set(['CONNECT', 'DELETE', 'GET', 'HEAD', 'OPTIONS', 'PATCH', 'POST', 'PUT', 'TRACE']);
const traceContext = new W3CTraceContextPropagator();
const headerSetter = { set: (headers, key, value) => headers.set(key, value) };

async function sendTraceBatch(spans) {
  let timer;
  try {
    const controller = new AbortController();
    timer = setTimeout(() => controller.abort(), exportTimeout);
    const response = await fetch('/otel/v1/traces', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JsonTraceSerializer.serializeRequest(spans),
      credentials: 'omit',
      mode: 'same-origin',
      redirect: 'error',
      keepalive: true,
      signal: controller.signal,
    });
    return response.ok ? ExportResultCode.SUCCESS : ExportResultCode.FAILED;
  } catch {
    return ExportResultCode.FAILED;
  } finally {
    clearTimeout(timer);
  }
}

function createBrowserTracer() {
  const processor = new BatchSpanProcessor({
    exporter: {
      export(spans, callback) {
        sendTraceBatch(spans).then(code => callback({ code }));
      },
      async shutdown() {},
    },
    maxQueueSize: 256,
    maxExportBatchSize: 32,
    scheduledDelayMillis: 1000,
    exportTimeoutMillis: exportTimeout,
  });
  return new TracerProvider({
    resource: resourceFromAttributes({ 'service.name': 'qatu-frontend' }),
    spanProcessors: [processor],
  }).getTracer('qatu-frontend.api');
}

async function readTracingPreference(signal) {
  const response = await fetch('/qatu-observability-config.json', {
    credentials: 'omit',
    mode: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    signal,
  });
  if (!response.ok) return false;

  const contentType = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
  return contentType === 'application/json' && (await response.json())?.tracingEnabled === true;
}

async function loadBrowserTracer() {
  if (!globalThis.location || import.meta.env?.DEV) return undefined;

  let timer;
  try {
    const controller = new AbortController();
    const deadline = new Promise(resolve => {
      timer = setTimeout(() => {
        resolve(false);
        controller.abort();
      }, configTimeout);
    });
    if (await Promise.race([readTracingPreference(controller.signal), deadline])) {
      return createBrowserTracer();
    }
  } catch {
    // An unavailable or invalid runtime configuration does not enable tracing.
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

let browserTracer;

export function initializeApiTracing() {
  browserTracer ??= loadBrowserTracer();
  return browserTracer;
}

function finishSpan(span, status) {
  if (!span) return;

  try {
    if (status > 0) span.setAttribute('http.response.status_code', status);
    if (status >= 400 || status === undefined) {
      span.setAttribute('error.type', status === undefined ? 'network_error' : String(status));
      span.setStatus({ code: SpanStatusCode.ERROR });
    }
    span.end();
  } catch {
    // Telemetry must not change an API response or its error.
  }
}

export async function fetchApi(url, options = {}) {
  let span;
  try {
    const target = new URL(url, location.href);
    const isSameOriginApi = target.origin === location.origin && (target.pathname === '/api' || target.pathname.startsWith('/api/'));
    const tracer = isSameOriginApi && await initializeApiTracing();
    if (tracer) {
      const verb = (options.method ?? 'GET').toUpperCase();
      const method = requestMethods.has(verb) ? verb : '_OTHER';
      const headers = new Headers(options.headers);
      span = tracer.startSpan(method === '_OTHER' ? 'HTTP' : method, {
        kind: SpanKind.CLIENT,
        attributes: { 'http.request.method': method },
      }, ROOT_CONTEXT);
      traceContext.inject(trace.setSpan(ROOT_CONTEXT, span), headers, headerSetter);
      options = { ...options, headers };
    }
  } catch {
    // Retain the original request if trace setup fails.
  }

  try {
    const response = await fetch(url, options);
    finishSpan(span, response.status);
    return response;
  } catch (error) {
    finishSpan(span);
    throw error;
  }
}
