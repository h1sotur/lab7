# syntax=docker/dockerfile:1

ARG NODE_VERSION=24.16.0

FROM node:${NODE_VERSION}-alpine

WORKDIR /usr/src/app

# залежності ставляться окремим шаром: він перезбирається лише при зміні package*.json;
# разом із залежностями для розробки (nodemon), бо образ використовується для розробки
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# директорія для фото належить користувачу node, тому іменований том успадкує ці права
RUN mkdir -p /data/photos && chown node:node /data/photos

# сервер працює не від root
USER node

EXPOSE 3000 9229

# exec-форма: node отримує сигнали від docker stop напряму
CMD ["node", "server.js"]
