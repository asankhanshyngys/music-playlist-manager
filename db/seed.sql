-- Run after schema.sql

INSERT INTO genres (name) VALUES
  ('Pop'),
  ('Rock'),
  ('Hip-Hop'),
  ('R&B'),
  ('Soul'),
  ('Electronic'),
  ('Indie'),
  ('Jazz'),
  ('Country'),
  ('Classical'),
  ('Metal'),
  ('Latin');

-- The genre id is looked up by name, so the ids are never written by hand
INSERT INTO songs (title, artist, album, genre_id, duration_sec, explicit, release_date) VALUES
  ('Blinding Lights', 'The Weeknd', 'After Hours', (SELECT id FROM genres WHERE name = 'Pop'), 200, false, '2019-11-29'),
  ('Watermelon Sugar', 'Harry Styles', 'Fine Line', (SELECT id FROM genres WHERE name = 'Pop'), 174, false, '2019-11-16'),
  ('Levitating', 'Dua Lipa', 'Future Nostalgia', (SELECT id FROM genres WHERE name = 'Pop'), 203, false, '2020-03-27'),
  ('Good 4 U', 'Olivia Rodrigo', 'SOUR', (SELECT id FROM genres WHERE name = 'Pop'), 178, true, '2021-05-14'),
  ('Peaches', 'Justin Bieber', 'Justice', (SELECT id FROM genres WHERE name = 'R&B'), 198, false, '2021-03-19'),
  ('Montero (Call Me By Your Name)', 'Lil Nas X', 'Montero', (SELECT id FROM genres WHERE name = 'Hip-Hop'), 137, true, '2021-03-26'),
  ('Stay', 'The Kid LAROI, Justin Bieber', 'F*CK LOVE 3: OVER YOU', (SELECT id FROM genres WHERE name = 'Pop'), 141, false, '2021-07-09'),
  ('Industry Baby', 'Lil Nas X, Jack Harlow', 'Montero', (SELECT id FROM genres WHERE name = 'Hip-Hop'), 212, true, '2021-07-23'),
  ('Bad Habits', 'Ed Sheeran', '=', (SELECT id FROM genres WHERE name = 'Pop'), 231, false, '2021-06-25'),
  ('Shivers', 'Ed Sheeran', '=', (SELECT id FROM genres WHERE name = 'Pop'), 207, false, '2021-09-10'),
  ('1 AM', 'CIV', 'The Woods', (SELECT id FROM genres WHERE name = 'Hip-Hop'), 134, false, '2025-07-10'),
  ('As It Was', 'Harry Styles', 'Harry''s House', (SELECT id FROM genres WHERE name = 'Pop'), 167, false, '2022-04-01'),
  ('Hate that made you love me', 'Ariana Grande', 'Petal', (SELECT id FROM genres WHERE name = 'Pop'), 198, false, '2026-05-29'),
  ('Bohemian Rhapsody', 'Queen', 'A Night at the Opera', (SELECT id FROM genres WHERE name = 'Rock'), 355, false, '1975-10-31'),
  ('Smells Like Teen Spirit', 'Nirvana', 'Nevermind', (SELECT id FROM genres WHERE name = 'Rock'), 301, false, '1991-09-10'),
  ('Billie Jean', 'Michael Jackson', 'Thriller', (SELECT id FROM genres WHERE name = 'Pop'), 294, false, '1983-01-02'),
  ('Take Five', 'The Dave Brubeck Quartet', 'Time Out', (SELECT id FROM genres WHERE name = 'Jazz'), 324, false, '1959-12-14'),
  ('Get Lucky', 'Daft Punk', 'Random Access Memories', (SELECT id FROM genres WHERE name = 'Electronic'), 369, false, '2013-04-19'),
  ('Do I Wanna Know?', 'Arctic Monkeys', 'AM', (SELECT id FROM genres WHERE name = 'Indie'), 272, false, '2013-06-19'),
  ('HUMBLE.', 'Kendrick Lamar', 'DAMN.', (SELECT id FROM genres WHERE name = 'Hip-Hop'), 177, true, '2017-03-30'),
  ('Rolling in the Deep', 'Adele', '21', (SELECT id FROM genres WHERE name = 'Soul'), 228, false, '2010-11-29'),
  ('Anti-Hero', 'Taylor Swift', 'Midnights', (SELECT id FROM genres WHERE name = 'Pop'), 200, false, '2022-10-21'),
  ('Flowers', 'Miley Cyrus', 'Endless Summer Vacation', (SELECT id FROM genres WHERE name = 'Pop'), 200, false, '2023-01-12');
