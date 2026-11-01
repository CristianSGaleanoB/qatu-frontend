# QATU Frontend - Installation and Execution Guide

## Vue.js Frontend Project with Docker

This document explains how to install and run the QATU project frontend independently.

## Prerequisites

### Required Software:
- Docker version 20.x.x or higher
- Docker Compose version 2.x.x or higher
- Git to clone the repository
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Installation Verification:
```bash
docker --version
docker-compose --version
docker info
```

## Project Setup

### Clone from GitLab:
```bash
# Clone the frontend repository
git clone <FRONTEND_REPOSITORY_URL>
cd <FRONTEND_DIRECTORY_NAME>
```

## Frontend Project Structure

```
frontend/
├── docker-compose.yml           ← Frontend orchestration
├── docker-compose.dev.yml       ← Development configuration
├── .env.template                ← Configuration template
├── Dockerfile                   ← Docker configuration
├── nginx.conf                   ← Nginx configuration
├── package.json                 ← Vue.js dependencies
├── vite.config.js               ← Vite configuration
├── index.html                   ← Main HTML
├── src/                         ← Source code
│   ├── main.js                  ← Entry point
│   ├── App.vue                  ← Main component
│   ├── router/                  ← Router configuration
│   ├── views/                   ← Main pages
│   ├── components/              ← Reusable components
│   ├── assets/                  ← Static resources
│   ├── services/                ← API services
│   ├── utils/                   ← Utilities
│   └── styles/                  ← CSS/SCSS styles
├── public/                      ← Public files
│   ├── favicon.ico
│   └── manifest.json
└── dist/                        ← Production build (generated)
```

## Step-by-Step Installation

### Step 1: Configure Environment Variables
```bash
# Copy configuration template
cp .env.template .env

# Edit configuration file
nano .env  # or preferred editor
```

### Step 2: Environment Configuration in .env
```bash
# Backend API URL
VITE_API_BASE_URL=http://localhost:3000

# Firebase Configuration
VITE_FIREBASE_PROJECT_ID=your-firebase-project-id
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXX

# Application Configuration
VITE_APP_NAME=QATU
VITE_APP_VERSION=1.0.0
VITE_APP_DESCRIPTION=Quality Assurance Testing University

# Environment Configuration
VITE_NODE_ENV=production
```

### Step 3: Verify Structure
```bash
# Check key files
ls -la | grep -E "(docker-compose|\.env|Dockerfile|package.json|nginx.conf)"

# Should show:
# docker-compose.yml
# docker-compose.dev.yml
# .env
# .env.template
# Dockerfile
# package.json
# nginx.conf
```

## Frontend Execution

### Method 1: Production with Nginx (Recommended)
```bash
# Build and run frontend in production
docker-compose up -d

# Check status
docker-compose ps
```

### Method 2: Development with Hot-Reload
```bash
# For development with auto-reload
docker-compose -f docker-compose.dev.yml up -d

# Access application
# Frontend: http://localhost:5173
```

### Method 3: Local Development
```bash
# Install dependencies locally
npm install

# Start development server
npm run dev

# Access at http://localhost:5173
```

## Functionality Verification

### Container Verification
```bash
docker ps

# Expected output:
# CONTAINER ID   IMAGE                COMMAND                  CREATED         STATUS                    PORTS
# abc123def456   frontend_frontend    "nginx -g 'daemon of…"   2 minutes ago   Up 2 minutes (healthy)    0.0.0.0:8080->80/tcp
```

### Browser Tests
```bash
# Test web server
curl -I http://localhost:8080

# Expected output:
# HTTP/1.1 200 OK
# Server: nginx
# Date: [current date]
# Content-Type: text/html
# Content-Length: [size]
# Last-Modified: [modification date]
# Connection: keep-alive
# ETag: "[etag]"
# X-Frame-Options: SAMEORIGIN
# X-XSS-Protection: 1; mode=block
# X-Content-Type-Options: nosniff
# Referrer-Policy: no-referrer-when-downgrade
# Accept-Ranges: bytes
```

### Content Verification
```bash
# View main HTML
curl http://localhost:8080/ | head -20

# Verify static assets
curl -I http://localhost:8080/assets/index.css
curl -I http://localhost:8080/assets/index.js
```

### Browser Verification
Open http://localhost:8080 in browser and verify:
- [ ] Page loads correctly
- [ ] CSS applied correctly
- [ ] JavaScript works without errors
- [ ] No errors in browser console
- [ ] API requests work (if backend is available)

## Useful Commands

### Service Management
```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# Restart services
docker-compose restart

# View logs
docker-compose logs -f
docker-compose logs frontend

# Update code
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Development and Debugging
```bash
# Enter container
docker-compose exec frontend sh

# View application files
docker-compose exec frontend ls -la /usr/share/nginx/html/

# View nginx configuration
docker-compose exec frontend cat /etc/nginx/conf.d/default.conf

# Reload nginx
docker-compose exec frontend nginx -s reload
```

### Build and Deployment
```bash
# Build image manually
docker build -t qatu-frontend .

# Run image directly
docker run -d --name frontend-test -p 8080:80 qatu-frontend

# Test local build
npm run build
# Verify files in dist/
ls -la dist/
```

## Nginx Configuration

### Configuration File (nginx.conf)
```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    # gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    # SPA route handling
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Static assets cache
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Security: hide nginx version
    server_tokens off;

    # Error pages
    error_page 404 /index.html;
}
```

## Troubleshooting

### Common Issues

#### 1. "Port Already in Use"
```bash
# Kill process on port 8080
sudo lsof -ti:8080 | xargs kill -9

# Or use another port
docker-compose up -d --scale frontend=1
# Edit docker-compose.yml to change port
```

#### 2. "Permission Denied"
```bash
# Add user to docker group
sudo usermod -aG docker $USER
# Log out and log back in
```

#### 3. "404 Not Found" on Assets
```bash
# Verify files in container
docker-compose exec frontend ls -la /usr/share/nginx/html/assets/

# Rebuild image
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

#### 4. "API Connection Failed"
```bash
# Verify API configuration
docker-compose exec frontend env | grep VITE_API

# Verify backend connectivity
docker-compose exec frontend curl -I http://backend:3000
```

#### 5. "Build Fails"
```bash
# Clean node_modules cache
docker-compose down
docker system prune -f
docker-compose build --no-cache
```

## Advanced Configuration

### Additional Environment Variables
```bash
# For development
VITE_NODE_ENV=development
VITE_DEV_SERVER_PORT=5173

# For production
VITE_NODE_ENV=production
VITE_API_TIMEOUT=10000

# For analytics
VITE_ENABLE_ANALYTICS=true
VITE_SENTRY_DSN=your-sentry-dsn

# For maps
VITE_MAPS_API_KEY=your-maps-api-key

# For themes
VITE_DEFAULT_THEME=light
VITE_ENABLE_DARK_MODE=true
```

### Custom Docker Compose
```yaml
# docker-compose.production.yml
services:
  frontend:
    build:
      context: .
      dockerfile: Dockerfile
      target: production
    environment:
      VITE_API_BASE_URL: ${VITE_API_BASE_URL}
      VITE_NODE_ENV: production
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./ssl:/etc/nginx/ssl:ro
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost/"]
      interval: 30s
      timeout: 10s
      retries: 3
```

### HTTPS/SSL Configuration
```nginx
# Add to nginx.conf for HTTPS
server {
    listen 443 ssl http2;
    server_name localhost;

    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;

    # Secure SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Rest of configuration...
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name localhost;
    return 301 https://$server_name$request_uri;
}
```

## Backend Integration

### API Configuration
```javascript
// src/services/api.js
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

class ApiService {
    constructor() {
        this.baseURL = API_BASE_URL;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;

        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return response.json();
    }

    // API methods
    async get(endpoint) {
        return this.request(endpoint);
    }

    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }
}

export default new ApiService();
```

### Usage in Components
```vue
<!-- src/views/HomeView.vue -->
<template>
    <div class="home">
        <h1>QATU Frontend</h1>
        <div v-if="loading">Loading...</div>
        <div v-else>
            <p>API Status: {{ apiStatus }}</p>
            <button @click="testApi">Test API</button>
        </div>
    </div>
</template>

<script>
import api from '@/services/api.js';

export default {
    name: 'HomeView',
    data() {
        return {
            loading: false,
            apiStatus: 'Unknown'
        };
    },
    methods: {
        async testApi() {
            this.loading = true;
            try {
                const response = await api.get('/');
                this.apiStatus = 'Connected';
                console.log('API Response:', response);
            } catch (error) {
                this.apiStatus = 'Error';
                console.error('API Error:', error);
            } finally {
                this.loading = false;
            }
        }
    },
    mounted() {
        this.testApi();
    }
};
</script>
```

## Monitoring and Logs

### Application Logs
```bash
# View nginx logs
docker-compose logs frontend

# View logs in real time
docker-compose logs -f frontend

# View access logs
docker-compose exec frontend tail -f /var/log/nginx/access.log

# View error logs
docker-compose exec frontend tail -f /var/log/nginx/error.log
```

### Performance Monitoring
```bash
# Container resource usage
docker stats

# Container information
docker inspect frontend_frontend

# Performance test
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:8080/
```

## Production Deployment

### Production Checklist
- [ ] Configure production environment variables
- [ ] Minify and optimize assets
- [ ] Configure HTTPS/SSL
- [ ] Configure security headers
- [ ] Configure appropriate cache
- [ ] Test on multiple browsers
- [ ] Configure monitoring

### Production Commands
```bash
# Optimized build
npm run build

# Deployment
docker-compose -f docker-compose.production.yml up -d

# Verification
curl -I https://your-domain.com
```

## Build Optimization

### Size Reduction
```javascript
// vite.config.js
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    minify: 'terser',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['vue', 'vue-router'],
          firebase: ['firebase/app']
        }
      }
    }
  }
});
```

### Image Optimization
```dockerfile
# Optimized Dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

FROM nginx:alpine AS production
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN addgroup -g 1001 -S nginx && adduser -S nginx -u 1001 -G nginx
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost/ || exit 1
USER nginx
CMD ["nginx", "-g", "daemon off;"]
```

## Support and Contribution

### Issue Reporting
- Include screenshots
- Specify browser and version
- Include console error messages
- Describe steps to reproduce

### Contribution
1. Fork the repository
2. Create feature branch
3. Make descriptive commits
4. Submit pull request with screenshots

---

## Documentation Structure

This project includes the following documentation in the `doc/` directory:

- **README-FRONTEND.md**: Complete installation and configuration guide
- **INSTALACION-FRONTEND.sh**: Automated installation script
- **INTEGRACION-COMPLETA.md**: Backend integration guide

### Flujo de Trabajo Recomendido

1. **Clone repository**: `git clone <FRONTEND_REPOSITORY_URL>`
2. **Go to doc directory**: `cd doc/`
3. **Review documentation**: Read README-FRONTEND.md completely
4. **Install automatically**: Run `./INSTALACION-FRONTEND.sh`
5. **Verify functionality**: Follow verification steps

## Quick Reference Commands

```bash
# Complete installation (using script)
./INSTALACION-FRONTEND.sh

# Manual: Start services
docker-compose up -d

# Verify web server
curl -I http://localhost:8080

# View nginx logs
docker-compose logs -f frontend

# Check status
docker-compose ps

# Enter container
docker-compose exec frontend sh

# Reload nginx
docker-compose exec frontend nginx -s reload

# Stop services
docker-compose down

# Rebuild image
docker-compose build --no-cache
```

## Access URLs

- **Web Application**: http://localhost:8080
- **Nginx Server**: http://localhost:8080
- **Health Check**: curl http://localhost:8080/

## Backend Integration

The frontend is designed to integrate with the QATU backend:

- **Backend URL**: Configurable in `VITE_API_BASE_URL` variable
- **Default**: http://localhost:3000
- **API Methods**: See "Backend Integration" section
- **Requirement**: Backend must be running on the configured port