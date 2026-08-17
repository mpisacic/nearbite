FROM node:22-alpine

# Install wget for healthcheck
RUN apk add --no-cache wget

WORKDIR /app

# Copy workspace root config
COPY package.json package-lock.json* ./

# Copy shared package
COPY packages/shared/package.json packages/shared/
COPY packages/shared/src packages/shared/src

# Copy backend
COPY backend/package.json backend/
COPY backend/tsconfig.json backend/tsconfig.build.json backend/
COPY backend/prisma backend/prisma
COPY backend/src backend/src

# Install only the workspaces needed for backend
RUN npm install --workspace @nearbite/shared --workspace @nearbite/backend

# Build backend — the Prisma client must be generated first, otherwise the
# query results are untyped and `tsc` fails under `strict`
WORKDIR /app/backend
RUN npm run prisma:generate
RUN npm run build

# Copy entrypoint
COPY backend/entrypoint.sh /app/backend/entrypoint.sh
RUN chmod +x /app/backend/entrypoint.sh

ENV PORT=3000
EXPOSE 3000

ENTRYPOINT ["/app/backend/entrypoint.sh"]
