import { TextDecoder, TextEncoder } from 'node:util';
import { jest } from '@jest/globals';

jest.unstable_unmockModule('../src/services/api/apiClient.js');
jest.unstable_mockModule('../src/services/auth/TokenService.js', () => ({
  getCurrentUserToken: async () => 'private-token',
}));
jest.unstable_mockModule('../src/services/api/AuthService.js', () => ({
  getCurrentUser: jest.fn(),
}));

const originalFetch = globalThis.fetch;
const originalTextEncoder = globalThis.TextEncoder;
const responseData = { data: { id: 'private-id', attributes: { name: 'private-name' } } };
const apiResponse = { ok: true, status: 200, json: async () => responseData };
const configPath = '/qatu-observability-config.json';
const exportPath = '/otel/v1/traces';
const jsonConfig = (tracingEnabled) => ({
  ok: true,
  headers: new Headers({ 'Content-Type': 'application/json; charset=utf-8' }),
  json: async () => ({ tracingEnabled }),
});
let apiClient, UserManagementViewModel, apiFetch, configFetch, traceFetch;

beforeEach(async () => {
  jest.resetModules();
  jest.useFakeTimers();
  globalThis.TextEncoder = TextEncoder;
  apiFetch = jest.fn().mockResolvedValue(apiResponse);
  configFetch = jest.fn().mockResolvedValue(jsonConfig(true));
  traceFetch = jest.fn().mockResolvedValue({ ok: true });
  globalThis.fetch = jest.fn((url, options) => {
    if (url === configPath) return configFetch(options);
    if (url === exportPath) return traceFetch(options);
    return apiFetch(url, options);
  });
  ({ apiClient } = await import('../src/services/api/apiClient.js'));
  ({ UserManagementViewModel } = await import('../src/viewmodels/pages/UserManagementViewModel.js'));
});

afterEach(async () => {
  await jest.runOnlyPendingTimersAsync();
  jest.useRealTimers();
  globalThis.fetch = originalFetch;
  globalThis.TextEncoder = originalTextEncoder;
});

function traceParentAt(callIndex) {
  const headers = new Headers(apiFetch.mock.calls[callIndex][1].headers);
  const traceparent = headers.get('traceparent');
  expect(traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
  expect(headers.has('baggage')).toBe(false);
  expect(headers.get('Authorization')).toBe('Bearer private-token');
  return traceparent.split('-').slice(1, 3);
}

async function exportedSpans() {
  await jest.runOnlyPendingTimersAsync();
  expect(traceFetch).toHaveBeenCalledTimes(1);
  const [options] = traceFetch.mock.calls[0];
  expect(options).toMatchObject({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    mode: 'same-origin',
    redirect: 'error',
  });
  const json = new TextDecoder().decode(options.body);
  expect(json).not.toMatch(/private-|Authorization|baggage|url\.full|url\.path/);
  const { resourceSpans } = JSON.parse(json);
  expect(resourceSpans[0].resource.attributes).toContainEqual({
    key: 'service.name',
    value: { stringValue: 'qatu-frontend' },
  });
  return resourceSpans[0].scopeSpans[0].spans;
}

it.each([
  ['absent runtime configuration', () => configFetch.mockResolvedValue({ ok: false, status: 404 })],
  ['an HTML fallback', () => configFetch.mockResolvedValue({ ok: true, headers: new Headers({ 'Content-Type': 'text/html' }) })],
  ['a non-boolean opt-in', () => configFetch.mockResolvedValue(jsonConfig('true'))],
  ['a network failure', () => configFetch.mockRejectedValue(new TypeError('Unavailable'))],
])('does not trace production API fetches with %s', async (_scenario, mockConfig) => {
  mockConfig();
  await Promise.all([apiClient.get('/products'), apiClient.get('/products')]);
  expect(configFetch).toHaveBeenCalledTimes(1);
  expect(configFetch).toHaveBeenCalledWith(expect.objectContaining({
    credentials: 'omit', mode: 'same-origin', redirect: 'error', cache: 'no-store',
  }));
  expect(apiFetch).toHaveBeenCalledTimes(2);
  for (const [, options] of apiFetch.mock.calls) {
    expect(new Headers(options.headers).has('traceparent')).toBe(false);
  }
  await jest.runOnlyPendingTimersAsync();
  expect(traceFetch).not.toHaveBeenCalled();
});

it('continues normally if reading the opt-in stalls', async () => {
  configFetch.mockReturnValue(new Promise(() => {}));
  const pending = apiClient.get('/products');
  await jest.advanceTimersByTimeAsync(500);
  await expect(pending).resolves.toEqual({ id: 'private-id', name: 'private-name' });
  expect(configFetch.mock.calls[0][0].signal.aborted).toBe(true);
  expect(new Headers(apiFetch.mock.calls[0][1].headers).has('traceparent')).toBe(false);
  expect(traceFetch).not.toHaveBeenCalled();
});

it('exports only safe API metadata and propagates the exported client span as the parent', async () => {
  const endpoint = '/products/private-id?search=private-query';
  const body = { name: 'private-request-body' };
  await expect(apiClient.post(endpoint, body)).resolves.toEqual({ id: 'private-id', name: 'private-name' });
  expect(apiFetch.mock.calls[0][0]).toBe(`/api${endpoint}`);
  expect(apiFetch.mock.calls[0][1].body).toBe(JSON.stringify(body));
  const [traceId, spanId] = traceParentAt(0);
  const spans = await exportedSpans();
  expect(spans).toHaveLength(1);
  expect(spans[0]).toMatchObject({
    traceId, spanId, name: 'POST', kind: 3,
    attributes: expect.arrayContaining([
      { key: 'http.request.method', value: { stringValue: 'POST' } },
      { key: 'http.response.status_code', value: { intValue: 200 } },
    ]),
  });
});

it.each([['postFormData', 'POST'], ['patchFormData', 'PATCH']])('traces %s without setting a multipart content type', async (method, verb) => {
  const body = new FormData();
  body.append('file', 'private-upload');
  await apiClient[method]('/products', body);
  const [, options] = apiFetch.mock.calls[0];
  expect(options.method).toBe(verb);
  expect(options.body).toBe(body);
  expect(new Headers(options.headers).has('Content-Type')).toBe(false);
  const [traceId, spanId] = traceParentAt(0);
  expect(await exportedSpans()).toMatchObject([{ traceId, spanId, name: verb }]);
});

it('traces authorized user management through the same-origin backend route and preserves 204 handling', async () => {
  apiFetch.mockResolvedValueOnce({ ok: true, status: 204 });
  const viewModel = new UserManagementViewModel();
  await expect(viewModel.fetchWithAuth('/admin/users/private-id', { method: 'DELETE' })).resolves.toBeNull();
  expect(apiFetch.mock.calls[0][0]).toBe('/api/admin/users/private-id');
  const [traceId, spanId] = traceParentAt(0);
  expect(await exportedSpans()).toMatchObject([{ traceId, spanId, name: 'DELETE' }]);
});

it('leaves a configured cross-origin user management request untraced', async () => {
  const viewModel = new UserManagementViewModel();
  viewModel.API_BASE_URL = 'https://backend.example.test/api';
  await expect(viewModel.fetchWithAuth('/admin/users')).resolves.toEqual(responseData);
  expect(apiFetch.mock.calls[0][0]).toBe('https://backend.example.test/api/admin/users');
  expect(new Headers(apiFetch.mock.calls[0][1].headers).has('traceparent')).toBe(false);
  await jest.runOnlyPendingTimersAsync();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('records failed API calls without replacing their errors, even when the Collector is unavailable', async () => {
  const networkError = new TypeError('private-network-error');
  apiFetch.mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ message: 'private-api-error' }) });
  apiFetch.mockRejectedValueOnce(networkError);
  await expect(apiClient.get('/products')).rejects.toThrow('private-api-error');
  await expect(apiClient.get('/products')).rejects.toBe(networkError);
  traceFetch.mockRejectedValueOnce(new TypeError('Collector unavailable'));
  const spans = await exportedSpans();
  expect(spans.map(({ status }) => status.code)).toEqual([2, 2]);
  await expect(apiClient.get('/products')).resolves.toEqual({ id: 'private-id', name: 'private-name' });
});
