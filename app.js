const express = require('express');
const formsRouter = require('./routes/forms');
const { notFound, errorHandler } = require('./middleware');

function createApp(photoDir) {
  const app = express();

  app.use('/', formsRouter);

  // 404 і помилки: в кінці, після маршрутів
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
