# ---- Development Stage ----
FROM node:20-alpine AS development
WORKDIR /app
COPY ./entrypoint.sh /entrypoint.sh
EXPOSE 3000
RUN chmod +x /entrypoint.sh
CMD ["/entrypoint.sh", "dev"]

# ---- Build Stage ----
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install --production=false
COPY . .
RUN npm run build

# ---- Production Stage ----
FROM node:20-alpine AS production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install --production --ignore-scripts --prefer-offline
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/next.config.ts ./next.config.ts
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
EXPOSE 3000
ENV NODE_ENV=production
CMD ["npm", "run", "start"] 