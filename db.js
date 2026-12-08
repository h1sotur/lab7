const pgp = require('pg-promise')();

// змінні середовища передає Docker (env_file) або dotenv під час локального запуску
module.exports = pgp({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});
