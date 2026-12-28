-- Run on an empty database, before seed.sql

-- Second table: one genre has many songs
CREATE TABLE genres (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

-- Main table
CREATE TABLE songs (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  artist VARCHAR(100) NOT NULL,
  album VARCHAR(100) NOT NULL,
  genre_id INTEGER NOT NULL REFERENCES genres(id) ON DELETE RESTRICT,
  duration_sec INTEGER NOT NULL CHECK (duration_sec BETWEEN 1 AND 3600),
  explicit BOOLEAN NOT NULL,
  release_date DATE NOT NULL CHECK (release_date >= '1900-01-01')
);

-- The same song (title + artist, any case) cannot be added twice
CREATE UNIQUE INDEX songs_title_artist_unique ON songs (LOWER(title), LOWER(artist));
