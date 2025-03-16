FROM node:22.14-alpine as builder

ENV NODE_ENV build

USER node
WORKDIR /home/node

COPY package.json yarn.lock ./

RUN yarn install --frozen-lockfile

COPY --chown=node:node . .

RUN npx prisma generate \
    && yarn build \
    && yarn install --production --ignore-scripts --prefer-offline

FROM node:22.14-alpine

ENV NODE_ENV production

USER node
WORKDIR /home/node

COPY --from=builder --chown=node:node /home/node/package.json /home/node/yarn.lock ./
COPY --from=builder --chown=node:node /home/node/node_modules ./node_modules/
COPY --from=builder --chown=node:node /home/node/dist ./dist/

CMD ["node", "dist/main.js"]