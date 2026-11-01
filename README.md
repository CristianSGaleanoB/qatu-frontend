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

## Migration scope

The application source, tests, Docker/Nginx configuration, lockfile, and environment template were retained from the original project. The package metadata now points to this Capstone repository.

The inherited operational GitLab pipeline was intentionally not migrated because it can build, publish, and trigger deployments in a legacy namespace. Week 1 CI will introduce a safe validation-only baseline separately.

## Current limitations

- A running backend, Firebase project, and MQTT broker are external dependencies.
- Some localhost endpoints are legacy development defaults and will be addressed through environment/configuration work, not silently changed during this migration.
- Deployment is out of scope for this baseline.
