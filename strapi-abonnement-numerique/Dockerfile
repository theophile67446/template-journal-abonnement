FROM node:20-alpine
WORKDIR /app

# qpdf : linearisation Fast Web View (lecteur PDF)
RUN apk add --no-cache python3 make g++ qpdf

COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps && npm install pg --save

COPY . .
RUN npm run build

EXPOSE 1337
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=1337

CMD ["npm", "run", "start"]
