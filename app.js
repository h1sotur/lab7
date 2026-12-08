const express = require('express');
const formsRouter = require('./routes/forms');
const { createItemsRouter } = require('./routes/items');
const { createPhotoRouter } = require('./routes/photo');
const searchRouter = require('./routes/search');
const { notFound, errorHandler } = require('./middleware');

function createApp(photoDir) {
  const app = express();

  // JSON-тіло для PATCH, тіло форми пошуку (urlencoded);
  // multipart/form-data розбирає multer лише в маршрутах, які приймають файли
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  app.use('/', formsRouter);
  app.use('/', createItemsRouter(photoDir));
  app.use('/', createPhotoRouter(photoDir));
  app.use('/', searchRouter);

  // 404 і помилки: в кінці, після маршрутів
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
