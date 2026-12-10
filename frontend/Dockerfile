# ---- Stage 1: Build React app ----
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build tanpa VITE_API_URL — akan di-inject saat runtime via entrypoint.sh
RUN npm run build

# ---- Stage 2: Serve static files ----
FROM node:22-alpine

# Install serve untuk static file server (ringan, tanpa Nginx)
RUN npm install -g serve

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY entrypoint.sh ./entrypoint.sh
RUN sed -i 's/\r$//' ./entrypoint.sh && chmod +x ./entrypoint.sh

EXPOSE 80

ENTRYPOINT ["./entrypoint.sh"]
