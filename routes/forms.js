const path = require('node:path');
const express = require('express');
const { methodNotAllowed } = require('../middleware');

const router = express.Router();
const FORMS_DIR = path.join(__dirname, '..', 'public');

// кожна форма — окремий HTML-файл; HEAD Express обробляє тим самим маршрутом, що й GET
for (const form of ['RegisterForm.html', 'SearchForm.html']) {
  router
    .route(`/${form}`)
    .get((req, res) => res.sendFile(path.join(FORMS_DIR, form)))
    .all(methodNotAllowed('GET', 'HEAD'));
}

module.exports = router;
