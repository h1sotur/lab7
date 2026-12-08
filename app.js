const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');
const formsRouter = require('./routes/forms');
const { createItemsRouter } = require('./routes/items');
const { createPhotoRouter } = require('./routes/photo');
const searchRouter = require('./routes/search');
const { notFound, errorHandler } = require('./middleware');

// специфікація читається з файлу під час запуску, у коді її копії немає
const spec = YAML.parse(fs.readFileSync(path.join(__dirname, 'openapi.yaml'), 'utf8'));

function createApp(photoDir) {
  const app = express();

  // JSON-тіло для PATCH, тіло форми пошуку (urlencoded);
  // multipart/form-data розбирає multer лише в маршрутах, які приймають файли
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));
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
