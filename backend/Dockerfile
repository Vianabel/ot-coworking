FROM node:22.14-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install --frozen-lockfile
COPY . .
RUN npx prisma generate && npm run build

FROM node:22.14-alpine

WORKDIR /app
COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules/
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/dist ./dist/

# RUN npm prune --production

RUN if [ ! -f node_modules/.bin/pino-pretty ]; then npm install pino-pretty; fi

RUN npm install -g pino-pretty

RUN mkdir -p logs

RUN apk add --no-cache curl

EXPOSE 3408

CMD ["node", "dist/main.js"]