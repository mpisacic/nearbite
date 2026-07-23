#!/bin/sh
set -e

echo "Waiting for database to be ready..."
until node -e "
  const { PrismaClient } = require('@prisma/client');
  const db = new PrismaClient();
  db.\$connect().then(() => { console.log('DB ready'); process.exit(0); }).catch(() => process.exit(1));
" 2>/dev/null; do
  sleep 2
done

echo "Applying migrations..."
npx prisma migrate deploy

echo "Running seed..."
npx prisma db seed

echo "Starting server..."
exec node dist/index.js
