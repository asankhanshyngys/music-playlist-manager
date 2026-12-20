import { randomUUID } from 'node:crypto';
import * as songsRepository from '../repositories/songs.repository.js';
import { HttpError } from '../utils/HttpError.js';

// Business logic. No req/res here: services get plain values and
// return plain values, or throw an HttpError.

const SORT_FIELDS = ['title', 'artist', 'releaseDate', 'durationSec'];
const SORT_ORDERS = ['asc', 'desc'];
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// ---------- helpers ----------

function cleanSong(data) {
  return {
    title: data.title.trim(),
    artist: data.artist.trim(),
    album: data.album.trim(),
    genre: data.genre,
    durationSec: data.durationSec,
    explicit: data.explicit,
    releaseDate: data.releaseDate,
  };
}

function sameText(a, b) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

// Business rule: the same song (title + artist) cannot be added twice.
async function ensureNotDuplicate(song, ignoreId = null) {
  const songs = await songsRepository.findAll();
  const duplicate = songs.find(
    (item) =>
      item.id !== ignoreId &&
      sameText(item.title, song.title) &&
      sameText(item.artist, song.artist)
  );
  if (duplicate) {
    throw new HttpError(
      409,
      `Song "${song.title}" by ${song.artist} already exists (id ${duplicate.id})`
    );
  }
}

function parsePositiveInt(value, name, max) {
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new HttpError(400, `Query parameter "${name}" must be a positive whole number`);
  }
  const number = Number(value);
  if (max && number > max) {
    throw new HttpError(400, `Query parameter "${name}" must not be greater than ${max}`);
  }
  return number;
}

// Reads and checks the query parameters. Invalid values -> 400.
function parseQuery(query) {
  for (const [key, value] of Object.entries(query)) {
    if (typeof value !== 'string') {
      throw new HttpError(400, `Query parameter "${key}" must be given only once`);
    }
  }

  const artist = query.artist?.trim() || null;
  const search = query.search?.trim().toLowerCase() || null;

  const sort = query.sort || null;
  if (sort && !SORT_FIELDS.includes(sort)) {
    throw new HttpError(400, `Query parameter "sort" must be one of: ${SORT_FIELDS.join(', ')}`);
  }

  const order = query.order || 'asc';
  if (!SORT_ORDERS.includes(order)) {
    throw new HttpError(400, 'Query parameter "order" must be "asc" or "desc"');
  }

  const page = query.page === undefined ? 1 : parsePositiveInt(query.page, 'page');
  const limit =
    query.limit === undefined ? DEFAULT_LIMIT : parsePositiveInt(query.limit, 'limit', MAX_LIMIT);

  return { artist, search, sort, order, page, limit };
}

function compareSongs(a, b, field) {
  if (field === 'durationSec') {
    return a.durationSec - b.durationSec;
  }
  // title, artist and releaseDate (YYYY-MM-DD) can be compared as text
  return a[field].localeCompare(b[field], 'en', { sensitivity: 'base' });
}

// ---------- operations ----------

export async function listSongs(query) {
  const { artist, search, sort, order, page, limit } = parseQuery(query);
  let songs = await songsRepository.findAll();

  // 1. Filter by artist (original filter field, exact match, any case)
  if (artist) {
    songs = songs.filter((song) => sameText(song.artist, artist));
  }

  // 2. Search: partial match in title, artist or album, any case
  if (search) {
    songs = songs.filter((song) =>
      [song.title, song.artist, song.album].some((text) =>
        text.toLowerCase().includes(search)
      )
    );
  }

  // 3. Sort
  if (sort) {
    songs.sort((a, b) => compareSongs(a, b, sort));
    if (order === 'desc') {
      songs.reverse();
    }
  }

  // 4. Paginate
  const totalItems = songs.length;
  const totalPages = Math.ceil(totalItems / limit);
  const start = (page - 1) * limit;
  const data = songs.slice(start, start + limit);

  return {
    data,
    pagination: { page, limit, totalItems, totalPages },
  };
}

export async function getSong(id) {
  const song = await songsRepository.findById(id);
  if (!song) {
    throw new HttpError(404, `Song with id ${id} does not exist`);
  }
  return song;
}

export async function createSong(data) {
  const song = { id: randomUUID(), ...cleanSong(data) };
  await ensureNotDuplicate(song);
  return songsRepository.insert(song);
}

// PUT: every field is replaced, the id stays the same
export async function replaceSong(id, data) {
  await getSong(id);
  const song = { id, ...cleanSong(data) };
  await ensureNotDuplicate(song, id);
  return songsRepository.save(song);
}

// PATCH: only the sent fields change, the id stays the same
export async function updateSong(id, changes) {
  const existing = await getSong(id);
  const merged = { ...existing, ...changes };
  const song = { id, ...cleanSong(merged) };
  await ensureNotDuplicate(song, id);
  return songsRepository.save(song);
}

export async function deleteSong(id) {
  const deleted = await songsRepository.remove(id);
  if (!deleted) {
    throw new HttpError(404, `Song with id ${id} does not exist`);
  }
}

export async function getStats() {
  const songs = await songsRepository.findAll();

  const totalDurationSec = songs.reduce((sum, song) => sum + song.durationSec, 0);

  const songsByGenre = {};
  const songsByArtist = {};
  for (const song of songs) {
    songsByGenre[song.genre] = (songsByGenre[song.genre] || 0) + 1;
    songsByArtist[song.artist] = (songsByArtist[song.artist] || 0) + 1;
  }

  return {
    totalSongs: songs.length,
    totalDurationSec,
    averageDurationSec: songs.length ? Math.round(totalDurationSec / songs.length) : 0,
    explicitSongs: songs.filter((song) => song.explicit).length,
    songsByGenre,
    songsByArtist,
  };
}
