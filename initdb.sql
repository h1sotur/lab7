CREATE TABLE items (
  id          INTEGER      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(200) NOT NULL CHECK (btrim(name) <> ''),
  description TEXT         NOT NULL DEFAULT '',
  photo_file  VARCHAR(64)  UNIQUE,
  photo_type  VARCHAR(32),
  -- фото або є повністю (файл і тип), або його немає зовсім
  CONSTRAINT photo_complete CHECK ((photo_file IS NULL) = (photo_type IS NULL))
);
