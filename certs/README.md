# Local HTTPS certs (not versioned)

This folder holds local dev certs, ignored by git.

Generate self-signed certs for `nginx.conf` + `docker-compose.yml` (`./certs:/etc/nginx/certs:ro`):

```bash
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout certs/server.key -out certs/server.crt \
  -subj "/CN=localhost"
```

Files `server.key` / `server.crt` are intentionally gitignored and were purged from history before public release.
