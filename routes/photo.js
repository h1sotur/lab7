const path = require('node:path');
const express = require('express');
const db = require('../db');
const { parseId, toItem } = require('./items');
const { methodNotAllowed } = require('../middleware');
const { upload, detectImage, savePhoto, removePhoto } = require('../photos');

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
    .put(upload.single('photo'), async (req, res) => {
      const id = parseId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'id має бути цілим додатним числом' });
      }
      if (!req.is('multipart/form-data')) {
        return res.status(400).json({ error: 'Очікується тіло multipart/form-data з файлом у полі photo' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'Потрібно передати файл у полі photo' });
      }
      const image = detectImage(req.file.buffer);
      if (!image) {
        return res.status(400).json({ error: 'Фото має бути зображенням JPEG, PNG, GIF або WebP' });
      }

      // новий файл записується під новим ім'ям; один запит змінює рядок і повертає ім'я старого файлу
      const file = await savePhoto(photoDir, req.file.buffer, image.ext);
      let row;
      try {
        row = await db.oneOrNone(
          `UPDATE items AS i SET photo_file = $1, photo_type = $2
           FROM (SELECT id, photo_file AS old_file FROM items WHERE id = $3 FOR UPDATE) AS old
           WHERE i.id = old.id
           RETURNING i.*, old.old_file`,
          [file, image.type, id]
        );
      } catch (err) {
        await removePhoto(photoDir, file);
        throw err;
      }
      if (!row) {
        await removePhoto(photoDir, file);
        return res.status(404).json({ error: 'Річ не знайдено' });
      }
      // старе фото більше ніде не використовується
      await removePhoto(photoDir, row.old_file);
      res.json(toItem(row));
    })
    .all(methodNotAllowed('GET', 'HEAD', 'PUT'));

  return router;
}

module.exports = { createPhotoRouter };
