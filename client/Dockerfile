# Build stage — bake VITE_API_URL into the bundle
FROM node:20-slim AS build

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Run stage — minimal nginx serving the static bundle
FROM nginx:alpine

# nginx:alpine processes templates from /etc/nginx/templates/* via envsubst at start.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

COPY --from=build /app/dist /usr/share/nginx/html

# Cloud Run sends PORT; nginx template substitutes it.
ENV PORT=8080
EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
