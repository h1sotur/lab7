const express = require('express');
const db = require('../db');
const { parseId, toItem } = require('./items');
const { methodNotAllowed } = require('../middleware');

const router = express.Router();

// форма пошуку надсилає application/x-www-form-urlencoded: поля id та includePhoto
router
  .route('/search')
  .post(async (req, res) => {
    if (!req.is('application/x-www-form-urlencoded')) {
      return res.status(400).json({ error: 'Очікується тіло application/x-www-form-urlencoded (форма пошуку)' });
    }
    const id = parseId(req.body.id);
    if (!id) {
      return res.status(400).json({ error: 'id має бути цілим додатним числом' });
    }
    const row = await db.oneOrNone('SELECT * FROM items WHERE id = $1', [id]);
    if (!row) {
      return res.status(404).json({ error: 'Річ не знайдено' });
    }
    const item = toItem(row);
    // вимкнений прапорець браузер не надсилає зовсім, увімкнений — надсилає includePhoto=on
    if (req.body.includePhoto === undefined) {
      delete item.photo_url;
    }
    res.json(item);
  })
  .all(methodNotAllowed('POST'));

module.exports = router;
