FROM node:22-alpine

WORKDIR /app

# Copy workspace root config
COPY package.json package-lock.json* ./

# Copy shared package
COPY packages/shared/package.json packages/shared/
COPY packages/shared/src packages/shared/src

# Copy backend
COPY backend/package.json backend/
COPY backend/tsconfig.json backend/
COPY backend/prisma backend/prisma
COPY backend/src backend/src

# Install all workspace dependencies
RUN npm install --workspaces --include-workspace-root

# Build backend
WORKDIR /app/backend
RUN npm run build
RUN npm run prisma:generate

# Copy entrypoint
COPY backend/entrypoint.sh /app/backend/entrypoint.sh
RUN chmod +x /app/backend/entrypoint.sh

ENV PORT=3000
EXPOSE 3000

ENTRYPOINT ["/app/backend/entrypoint.sh"]
