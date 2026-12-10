# ---- Stage 1: Install production dependencies ----
FROM node:22-alpine AS deps

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

# ---- Stage 2: Build TypeScript ----
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- Stage 3: Production image ----
FROM node:22-alpine

# dumb-init for proper PID 1 & signal handling
RUN apk add --no-cache dumb-init

# Non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5002

# Copy package metadata, production deps & compiled output
COPY package*.json ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

# Prepare uploads directory & fix ownership
RUN mkdir -p uploads && \
    chown -R appuser:appgroup /app

USER appuser

EXPOSE 5002

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/server.js"]
