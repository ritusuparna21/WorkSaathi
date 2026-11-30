FROM node:22-alpine
WORKDIR /app
COPY server.js ./server.js
COPY public ./public
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
USER node
CMD ["node", "server.js"]
