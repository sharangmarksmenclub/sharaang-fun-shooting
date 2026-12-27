# Sharaang Fun Shooting — production image (Express + built React frontend).
# By default it stores data in a local SQLite file under /app/data (mount a volume there).
# To use Turso Cloud instead, pass TURSO_DATABASE_URL and TURSO_AUTH_TOKEN at runtime.
FROM node:24-slim

WORKDIR /app
ENV PORT=3000 \
    DATA_DIR=/app/data

COPY package.json package-lock.json ./
# Dev dependencies are needed for the Vite build below.
RUN npm ci --include=dev

COPY . .
RUN npm run build

ENV NODE_ENV=production

# SQLite database + session secret when no remote database is configured.
RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 3000
CMD ["node", "server.js"]
