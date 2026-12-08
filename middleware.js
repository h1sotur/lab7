const multer = require('multer');

// 405 для існуючого шляху з непідтримуваним методом; Allow перелічує дозволені методи
function methodNotAllowed(...methods) {
  return (req, res) => {
    res
      .set('Allow', methods.join(', '))
      .status(405)
      .json({ error: `Метод ${req.method} не підтримується для цього шляху` });
  };
}

function notFound(req, res) {
  res.status(404).json({ error: 'Маршрут не знайдено' });
}

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: 'Фото завелике (максимум 5 МБ)',
  LIMIT_FILE_COUNT: 'Можна передати лише один файл',
  LIMIT_UNEXPECTED_FILE: 'Файл очікується лише в полі photo',
};

// єдиний формат помилки для всіх операцій: {"error": "..."}
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }
  // помилки multer: завеликий файл, файл у невідомому полі тощо
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: MULTER_MESSAGES[err.code] || err.message });
  }
  // помилки express.json() та express.urlencoded()
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Тіло запиту не є коректним JSON' });
  }
  if (err.type) {
    return res.status(400).json({ error: 'Некоректне тіло запиту (розмір до 100 КБ, кодування UTF-8)' });
  }
  console.error(err);
  res.status(500).json({ error: 'Внутрішня помилка сервера' });
}

module.exports = { methodNotAllowed, notFound, errorHandler };
