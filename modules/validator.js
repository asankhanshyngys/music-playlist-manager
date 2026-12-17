export function validateSong(data) {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return 'Request body must be a JSON object';
  }

  for (const field of ['title', 'artist', 'album', 'genre']) {
    if (typeof data[field] !== 'string' || data[field].trim() === '') {
      return `Field "${field}" is required and must be a non-empty string`;
    }
  }

  if (
    typeof data.durationSec !== 'number' ||
    !Number.isFinite(data.durationSec) ||
    data.durationSec <= 0
  ) {
    return 'Field "durationSec" is required and must be a number greater than 0';
  }

  if (typeof data.explicit !== 'boolean') {
    return 'Field "explicit" is required and must be true or false';
  }

  if (
    typeof data.releaseDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.releaseDate) ||
    Number.isNaN(Date.parse(data.releaseDate))
  ) {
    return 'Field "releaseDate" is required and must be a valid date like 2024-05-31';
  }

  return null;
}

export function cleanSong(data) {
  return {
    title: data.title.trim(),
    artist: data.artist.trim(),
    album: data.album.trim(),
    genre: data.genre.trim(),
    durationSec: data.durationSec,
    explicit: data.explicit,
    releaseDate: data.releaseDate,
  };
}