import { pool } from '../config/db.js';

// The repositories are the only place with SQL queries.
// User values are always passed as parameters ($1, $2, ...), never put into the SQL text.

// Column names are converted to the field names used by the API.
// The date is returned as text, so time zones cannot shift it by a day.
const SELECT_SONG = `
  SELECT s.id, s.title, s.artist, s.album,
         s.genre_id AS "genreId", g.name AS genre,
         s.duration_sec AS "durationSec", s.explicit,
         TO_CHAR(s.release_date, 'YYYY-MM-DD') AS "releaseDate"
  FROM songs s
  JOIN genres g ON g.id = s.genre_id`;

// In LIKE, % and _ are special. Escape them, so they are searched as normal characters.
function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

// artist: exact match, search: partial match in title, artist or album. Both ignore case.
export async function findAll({ artist = null, search = null } = {}) {
  const conditions = [];
  const values = [];

  if (artist) {
    values.push(artist);
    conditions.push(`LOWER(s.artist) = LOWER($${values.length})`);
  }
  if (search) {
    values.push(`%${escapeLike(search)}%`);
    const n = values.length;
    conditions.push(`(s.title ILIKE $${n} OR s.artist ILIKE $${n} OR s.album ILIKE $${n})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(`${SELECT_SONG} ${where} ORDER BY s.id`, values);
  return rows;
}

// Returns the song, or null if it does not exist.
export async function findById(id) {
  const { rows } = await pool.query(`${SELECT_SONG} WHERE s.id = $1`, [id]);
  return rows[0] ?? null;
}

export async function insert(song) {
  const { rows } = await pool.query(
    `INSERT INTO songs (title, artist, album, genre_id, duration_sec, explicit, release_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [song.title, song.artist, song.album, song.genreId, song.durationSec, song.explicit, song.releaseDate]
  );
  // Read it again to get the genre name from the second table
  return findById(rows[0].id);
}

// Returns the updated song, or null if it does not exist.
export async function update(id, song) {
  const { rowCount } = await pool.query(
    `UPDATE songs
     SET title = $2, artist = $3, album = $4, genre_id = $5,
         duration_sec = $6, explicit = $7, release_date = $8
     WHERE id = $1`,
    [id, song.title, song.artist, song.album, song.genreId, song.durationSec, song.explicit, song.releaseDate]
  );
  return rowCount > 0 ? findById(id) : null;
}

// Returns true if a song was deleted, false if the id was not found.
export async function remove(id) {
  const { rowCount } = await pool.query('DELETE FROM songs WHERE id = $1', [id]);
  return rowCount > 0;
}
