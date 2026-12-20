import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'songs.json');

// The repository is the only place that touches data/songs.json.

async function readAll() {
  let text;
  try {
    text = await readFile(DATA_FILE, 'utf-8');
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
    // The file does not exist yet: start with an empty list
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(DATA_FILE, '[]', 'utf-8');
    return [];
  }

  let songs;
  try {
    songs = JSON.parse(text);
  } catch {
    throw new Error('data/songs.json contains invalid JSON');
  }
  if (!Array.isArray(songs)) {
    throw new Error('data/songs.json must contain an array');
  }
  return songs;
}

async function writeAll(songs) {
  await writeFile(DATA_FILE, JSON.stringify(songs, null, 2), 'utf-8');
}

export async function findAll() {
  return readAll();
}

export async function findById(id) {
  const songs = await readAll();
  return songs.find((song) => song.id === id) ?? null;
}

export async function insert(song) {
  const songs = await readAll();
  songs.push(song);
  await writeAll(songs);
  return song;
}

// Replaces the stored song with the same id. Returns null if it does not exist.
export async function save(song) {
  const songs = await readAll();
  const index = songs.findIndex((item) => item.id === song.id);
  if (index === -1) {
    return null;
  }
  songs[index] = song;
  await writeAll(songs);
  return song;
}

// Returns true if a song was deleted, false if the id was not found.
export async function remove(id) {
  const songs = await readAll();
  const remaining = songs.filter((song) => song.id !== id);
  if (remaining.length === songs.length) {
    return false;
  }
  await writeAll(remaining);
  return true;
}
