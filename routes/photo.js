const path = require('node:path');
const express = require('express');
const db = require('../db');
const { parseId } = require('./items');
const { methodNotAllowed } = require('../middleware');

function createPhotoRouter(photoDir) {
  const router = express.Router();

  router
    .route('/inventory/:id/photo')
    .get(async (req, res) => {
      const id = parseId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'id має бути цілим додатним числом' });
      }
      const row = await db.oneOrNone('SELECT photo_file, photo_type FROM items WHERE id = $1', [id]);
      if (!row) {
        return res.status(404).json({ error: 'Річ не знайдено' });
      }
      if (!row.photo_file) {
        return res.status(404).json({ error: 'У речі ще немає фото' });
      }
      // Content-Type зображення і відсутність Content-Disposition: attachment —
      // браузер показує фото, а не пропонує його завантажити.
      // no-cache: після заміни фото браузер перепитає сервер (ETag), а не покаже старе
      res.type(row.photo_type).set('Cache-Control', 'no-cache');
      res.sendFile(path.join(photoDir, row.photo_file));
    })
    .all(methodNotAllowed('GET', 'HEAD'));

  return router;
}

module.exports = { createPhotoRouter };
