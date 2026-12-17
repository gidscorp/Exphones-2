FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
ENV NODE_ENV=production DB_PATH=/data/exphones.db UPLOAD_DIR=/data/uploads BACKUP_DIR=/data/backups PORT=3000
VOLUME /data
EXPOSE 3000
CMD ["node","server.js"]
