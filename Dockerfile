# Sharaang Fun Shooting — production image (Express + SQLite + built React frontend)
FROM node:24-slim

WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/app/data

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# SQLite database + session secret. Mount a volume here so data survives redeploys.
RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 3000
CMD ["node", "server.js"]
