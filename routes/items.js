const express = require('express');
const db = require('../db');
const { upload, detectImage, savePhoto, removePhoto } = require('../photos');
const { methodNotAllowed } = require('../middleware');

const MAX_NAME_LENGTH = 200;
const ID_RE = /^[1-9][0-9]{0,9}$/;
const MAX_ID = 2147483647; // найбільше значення INTEGER у PostgreSQL

// id з шляху чи форми: ціле додатне число, інакше null
function parseId(value) {
  if (typeof value !== 'string' || !ID_RE.test(value)) return null;
  const id = Number(value);
  return id <= MAX_ID ? id : null;
}

// назва обов'язкова: рядок, не з самих пробілів, до 200 символів
function checkName(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    return 'Назва (inventory_name) обов\'язкова';
  }
  if (value.trim().length > MAX_NAME_LENGTH) {
    return `Назва (inventory_name) має містити до ${MAX_NAME_LENGTH} символів`;
  }
  return null;
}

function checkDescription(value) {
  return typeof value === 'string' ? null : 'Опис (description) має бути рядком';
}

const PATCH_FIELDS = ['inventory_name', 'description'];

// тіло PATCH: JSON-об'єкт лише з inventory_name та/або description
function checkPatch(req) {
  const body = req.body;
  if (!req.is('application/json') || !body || typeof body !== 'object' || Array.isArray(body)) {
    return "Тіло запиту має бути JSON-об'єктом (Content-Type: application/json)";
  }
  const extra = Object.keys(body).filter((key) => !PATCH_FIELDS.includes(key));
  if (extra.length > 0) {
    return `Недозволені поля: ${extra.join(', ')} (змінювати можна лише inventory_name і description)`;
  }
  if (body.inventory_name === undefined && body.description === undefined) {
    return 'Потрібно передати inventory_name та/або description';
  }
  if (body.inventory_name !== undefined) {
    const problem = checkName(body.inventory_name);
    if (problem) return problem;
  }
  if (body.description !== undefined) {
    return checkDescription(body.description);
  }
  return null;
}

// рядок бази -> об'єкт відповіді Item; поля photo_file і photo_type клієнту не показуються
function toItem(row) {
  return {
    id: row.id,
    inventory_name: row.name,
    description: row.description,
    photo_url: row.photo_file ? `/inventory/${row.id}/photo` : null,
  };
}

function createItemsRouter(photoDir) {
  const router = express.Router();

  router
    .route('/register')
    .post(upload.single('photo'), async (req, res) => {
      if (!req.is('multipart/form-data')) {
        return res.status(400).json({ error: 'Очікується тіло multipart/form-data' });
      }
      const { inventory_name: name, description = '' } = req.body;
      const problem = checkName(name) || checkDescription(description);
      if (problem) {
        return res.status(400).json({ error: problem });
      }

      // фото необов'язкове: порожнє поле файлу multer пропускає, req.file не буде
      let photo = null;
      if (req.file) {
        const image = detectImage(req.file.buffer);
        if (!image) {
          return res.status(400).json({ error: 'Фото має бути зображенням JPEG, PNG, GIF або WebP' });
        }
        photo = { file: await savePhoto(photoDir, req.file.buffer, image.ext), type: image.type };
      }

      try {
        const row = await db.one(
          'INSERT INTO items (name, description, photo_file, photo_type) VALUES ($1, $2, $3, $4) RETURNING *',
          [name.trim(), description, photo?.file ?? null, photo?.type ?? null]
        );
        res.status(201).location(`/inventory/${row.id}`).json(toItem(row));
      } catch (err) {
        // річ не збереглася — файл без запису в базі не потрібен
        if (photo) await removePhoto(photoDir, photo.file);
        throw err;
      }
    })
    .all(methodNotAllowed('POST'));

  router
    .route('/inventory')
    .get(async (req, res) => {
      const rows = await db.any('SELECT * FROM items ORDER BY id');
      res.json(rows.map(toItem));
    })
    .all(methodNotAllowed('GET', 'HEAD'));

  router
    .route('/inventory/:id')
    .get(async (req, res) => {
      const id = parseId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'id має бути цілим додатним числом' });
      }
      const row = await db.oneOrNone('SELECT * FROM items WHERE id = $1', [id]);
      if (!row) {
        return res.status(404).json({ error: 'Річ не знайдено' });
      }
      res.json(toItem(row));
    })
    .patch(async (req, res) => {
      const id = parseId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'id має бути цілим додатним числом' });
      }
      const problem = checkPatch(req);
      if (problem) {
        return res.status(400).json({ error: problem });
      }
      // поле, якого немає в тілі, передається як null, і COALESCE залишає старе значення
      const { inventory_name: name, description } = req.body;
      const row = await db.oneOrNone(
        'UPDATE items SET name = COALESCE($1, name), description = COALESCE($2, description) WHERE id = $3 RETURNING *',
        [name?.trim() ?? null, description ?? null, id]
      );
      if (!row) {
        return res.status(404).json({ error: 'Річ не знайдено' });
      }
      res.json(toItem(row));
    })
    .delete(async (req, res) => {
      const id = parseId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'id має бути цілим додатним числом' });
      }
      const row = await db.oneOrNone('DELETE FROM items WHERE id = $1 RETURNING photo_file', [id]);
      if (!row) {
        return res.status(404).json({ error: 'Річ не знайдено' });
      }
      // разом із річчю видаляється і її фото
      await removePhoto(photoDir, row.photo_file);
      res.sendStatus(204);
    })
    .all(methodNotAllowed('GET', 'HEAD', 'PATCH', 'DELETE'));

  return router;
}

module.exports = { createItemsRouter, parseId, toItem };
