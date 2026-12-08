const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

// файл спершу тримається в пам'яті: на диск записується лише після перевірки, що це зображення
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_SIZE, files: 1 },
});

// тип визначається за першими байтами файлу (сигнатурою), а не за типом, який повідомив клієнт
const IMAGE_TYPES = [
  { type: 'image/jpeg', ext: '.jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: 'image/png', ext: '.png', test: (b) => b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) },
  { type: 'image/gif', ext: '.gif', test: (b) => ['GIF87a', 'GIF89a'].includes(b.toString('latin1', 0, 6)) },
  { type: 'image/webp', ext: '.webp', test: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' },
];

function detectImage(buffer) {
  return IMAGE_TYPES.find((image) => image.test(buffer)) || null;
}

// ім'я файлу формує сервер (випадковий UUID), тому ім'я від клієнта не потрапляє у шлях на диску
async function savePhoto(dir, buffer, ext) {
  const file = crypto.randomUUID() + ext;
  await fs.writeFile(path.join(dir, file), buffer);
  return file;
}

async function removePhoto(dir, file) {
  if (!file) return;
  try {
    await fs.unlink(path.join(dir, file));
  } catch (err) {
    // файлу вже немає — видаляти нічого; інші помилки лише записуємо в журнал
    if (err.code !== 'ENOENT') console.error('Не вдалося видалити фото', file, err);
  }
}

module.exports = { upload, detectImage, savePhoto, removePhoto };
