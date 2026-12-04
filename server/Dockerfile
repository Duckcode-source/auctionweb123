FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
COPY prisma ./prisma
COPY prisma7.config.ts ./prisma7.config.ts
RUN npm ci
COPY . .
RUN npm run check
ENV NODE_ENV=production PORT=5000
EXPOSE 5000
CMD ["node", "scripts/start.mjs"]
