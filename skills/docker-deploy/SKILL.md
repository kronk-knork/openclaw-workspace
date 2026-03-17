---
name: docker-deploy
description: Containerize and deploy applications with Docker. Use when creating Dockerfiles, setting up docker-compose, building images, or deploying containers. Supports multi-stage builds, development environments, and production deployments.
---

# Docker Deployment

Containerize and deploy applications with Docker.

## Quick Start

### Create a Dockerfile for Node.js app:

```dockerfile
# Multi-stage build for production
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --only=production

COPY --from=builder /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/app.js"]
```

### Create docker-compose.yml:

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongo:27017/myapp
    depends_on:
      - mongo
    restart: unless-stopped

  mongo:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - app
    restart: unless-stopped

volumes:
  mongo-data:
```

## Common Patterns

### Frontend + Backend + Database:
```yaml
version: '3.8'

services:
  frontend:
    build: ./frontend
    ports:
      - "5173:5173"
    volumes:
      - ./frontend:/app
      - /app/node_modules
    command: npm run dev
    environment:
      - VITE_API_URL=http://localhost:3000

  backend:
    build: ./backend
    ports:
      - "3000:3000"
    volumes:
      - ./backend:/app
      - /app/node_modules
    environment:
      - NODE_ENV=development
      - MONGODB_URI=mongodb://mongo:27017/devdb
    depends_on:
      - mongo

  mongo:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db

volumes:
  mongo-data:
```

### Nginx Reverse Proxy (nginx.conf):
```nginx
events {
    worker_connections 1024;
}

http {
    upstream backend {
        server app:3000;
    }

    server {
        listen 80;
        server_name localhost;

        location / {
            proxy_pass http://backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
        }
    }
}
```

## Commands

### Build and run:
```bash
# Build image
docker build -t myapp:latest .

# Run container
docker run -p 3000:3000 -e NODE_ENV=production myapp:latest

# Docker Compose
docker-compose up -d          # Start in background
docker-compose down           # Stop
docker-compose logs -f        # Follow logs
docker-compose build          # Rebuild images
```

### Cleanup:
```bash
docker system prune -f          # Remove unused containers/images
docker volume prune -f          # Remove unused volumes
```

## Best Practices

1. **Use multi-stage builds** - Smaller production images
2. **Don't run as root** - Create non-root user
3. **Use .dockerignore** - Exclude node_modules, .git, etc.
4. **Pin base image versions** - Use `node:20-alpine` not `node:latest`
5. **Health checks** - Add HEALTHCHECK instruction
6. **One process per container** - Use separate containers for app, db, nginx

### Sample .dockerignore:
```
node_modules
npm-debug.log
.git
.env
.env.local
dist
build
.DS_Store
*.log
```

## Scripts

See `scripts/` for:
- `docker-build.sh` - Build with proper tagging
- `docker-deploy.sh` - Deploy to remote server
- `docker-cleanup.sh` - Clean up unused resources

## References

- [Dockerfile Best Practices](references/dockerfile-guide.md)
- [Docker Compose Patterns](references/compose-patterns.md)
- [Security Hardening](references/docker-security.md)
