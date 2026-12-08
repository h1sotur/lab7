require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const { program, InvalidArgumentError } = require('commander');
const express = require('express');
const db = require('./db');

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new InvalidArgumentError('порт має бути цілим числом від 1 до 65535');
  }
  return port;
}

program
  .name('server.js')
  .description('Сервіс інвентаризації')
  .requiredOption('-H, --host <host>', 'адреса, на якій слухає сервер')
  .requiredOption('-p, --port <port>', 'порт сервера', parsePort)
  .requiredOption('-d, --dir <path>', 'директорія для файлів фото')
  .showHelpAfterError('(усі три параметри обов\'язкові, див. --help)')
  .parse();

const { host, port } = program.opts();
const photoDir = path.resolve(program.opts().dir);

// директорію, якої ще немає, створюємо під час запуску
fs.mkdirSync(photoDir, { recursive: true });

const app = express();

app.use((req, res) => {
  res.status(404).json({ error: 'Маршрут не знайдено' });
});

async function start() {
  // перевіряємо з'єднання з базою до того, як приймати запити
  await db.one('SELECT 1');
  console.log(`База даних ${process.env.DB_HOST}:${process.env.DB_PORT} підключена`);
  app.listen(port, host, () => {
    console.log(`Сервер слухає http://${host}:${port}, фото зберігаються в ${photoDir}`);
  });
}

start().catch((err) => {
  console.error('Не вдалося запустити сервер:', err.message);
  process.exit(1);
});
