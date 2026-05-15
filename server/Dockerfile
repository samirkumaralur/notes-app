FROM node:20-slim

WORKDIR /app

# Install only production deps first for better layer caching
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy app source
COPY . .

ENV NODE_ENV=production
# Cloud Run injects PORT — our code already reads process.env.PORT
EXPOSE 8080

CMD ["node", "index.js"]
