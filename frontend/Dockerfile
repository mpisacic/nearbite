FROM node:22-alpine AS builder

WORKDIR /app

# Copy workspace root config
COPY package.json package-lock.json* ./

# Copy shared package
COPY packages/shared/package.json packages/shared/
COPY packages/shared/src packages/shared/src

# Copy frontend
COPY frontend/package.json frontend/
COPY frontend/tsconfig.json frontend/
COPY frontend/vite.config.ts frontend/
COPY frontend/vite-env.d.ts frontend/
COPY frontend/index.html frontend/
COPY frontend/src frontend/src

# Install only the workspaces needed for frontend
RUN npm install --workspace @nearbite/shared --workspace @nearbite/frontend

# Build frontend
WORKDIR /app/frontend
RUN npm run build

# Production stage
FROM nginx:1.27-alpine

COPY --from=builder /app/frontend/dist /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
