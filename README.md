# Qatu marketplace frontend

This repository contains Qatu's browser client: a Vanilla JavaScript single-page application for the digital marketplace. It was imported as the Week 1 Capstone baseline from `qatu-frontend` commit `3b390b5aa8bbd83c38e168593ef04bf5f497be7e`.

## Quick start

1. Use Node.js 20 or later.
2. Copy `.env.template` to `.env` and provide the Firebase web configuration.
3. Run `npm ci`, then `npm run dev`.

The Vite development server serves the application on its reported local URL and proxies `/api` requests to the backend service on port 3000.

## Stack and integration points

| Area | Implementation |
| --- | --- |
| Application | Vanilla JavaScript ES modules with a custom MVVM structure |
| Build | Vite 7 |
| Authentication | Firebase Web Auth |
| Realtime messaging | MQTT over WebSocket (port 9001 by default) |
| Backend contract | HTTP requests under `/api` |
| Validation | `npm run build` and `npm test` |

The Firebase template declares `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, and `VITE_FIREBASE_MEASUREMENT_ID`. Do not commit `.env` files or TLS key material.

## Browser traces

Browser tracing is off by default. To enable it without rebuilding the frontend, serve `GET /qatu-observability-config.json` as `application/json` with `{"tracingEnabled":true}`. The frontend reads it once per page load, without credentials, and treats a missing, invalid, or unavailable response as disabled. The request starts with app initialization; an API request waits no longer than the 500 ms configuration timeout.

When enabled, production builds trace same-origin `/api` fetches, including JSON, uploads, and user management. Each request carries a W3C `traceparent`; the backend can use it to create a child span. The frontend sends batched [OTLP HTTP/JSON](https://opentelemetry.io/docs/specs/otlp/#otlphttp) to `POST /otel/v1/traces` under the service name `qatu-frontend`. The deployment proxy must forward that endpoint to the Collector's `/v1/traces` receiver.

To verify a deployment, trigger a marketplace API request and inspect its `traceparent` in the browser's Network panel. After the batch exports, look up that trace ID in the tracing backend and check that the backend span is a child of the `qatu-frontend` span.

Spans contain only the HTTP method, status code, and a generic failure type. They omit URLs, headers, bodies, and error messages; export requests omit credentials. Vite development does not export traces. An unreachable Collector can drop trace batches without changing API responses or errors.

## Migration scope

The application source, tests, Docker/Nginx configuration, lockfile, and environment template were retained from the original project. The package metadata now points to this Capstone repository.

The inherited operational GitLab pipeline was intentionally not migrated because it can build, publish, and trigger deployments in a legacy namespace. Week 1 CI will introduce a safe validation-only baseline separately.

## Current limitations

- A running backend, Firebase project, and MQTT broker are external dependencies.
- Some localhost endpoints are legacy development defaults and will be addressed through environment/configuration work, not silently changed during this migration.
- Deployment is out of scope for this baseline.
