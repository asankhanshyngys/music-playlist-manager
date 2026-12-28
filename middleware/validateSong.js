import { HttpError } from '../utils/HttpError.js';

const MAX_TEXT_LENGTH = 100;
const MAX_DURATION_SEC = 3600; // 1 hour
const MAX_INTEGER = 2147483647; // the biggest PostgreSQL INTEGER

function checkText(value, label) {
  if (typeof value !== 'string') return `${label} must be a string`;
  if (value.trim() === '') return `${label} must not be empty`;
  if (value.trim().length > MAX_TEXT_LENGTH) {
    return `${label} must be at most ${MAX_TEXT_LENGTH} characters`;
  }
  return null;
}

function isRealDate(text) {
  // "2024-02-30" would turn into March 1st, so it fails this check
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

// One check per field. Each returns an error message, or null if the value is fine.
const FIELD_RULES = {
  title: (value) => checkText(value, 'Title'),
  artist: (value) => checkText(value, 'Artist'),
  album: (value) => checkText(value, 'Album'),
  // Only the type is checked here. If the genre does not exist, the foreign key
  // in the database rejects it and the error handler returns 400.
  genreId: (value) => {
    if (!Number.isInteger(value) || value < 1 || value > MAX_INTEGER) {
      return 'Choose a genre (genreId must be a positive whole number)';
    }
    return null;
  },
  durationSec: (value) => {
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      return 'Duration must be a whole number of seconds';
    }
    if (value < 1 || value > MAX_DURATION_SEC) {
      return `Duration must be between 1 and ${MAX_DURATION_SEC} seconds`;
    }
    return null;
  },
  explicit: (value) => {
    if (typeof value !== 'boolean') return 'Explicit must be true or false';
    return null;
  },
  releaseDate: (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !isRealDate(value)) {
      return 'Release date must be a valid date in the format YYYY-MM-DD';
    }
    const today = new Date().toISOString().slice(0, 10);
    if (value > today) return 'Release date cannot be in the future';
    if (value < '1900-01-01') return 'Release date cannot be before 1900';
    return null;
  },
};

const ALLOWED_FIELDS = Object.keys(FIELD_RULES);

/**
 * Reusable validation middleware for songs.
 *   mode "create"  (POST)  - all fields are required
 *   mode "replace" (PUT)   - all fields are required
 *   mode "update"  (PATCH) - only the sent fields are checked, at least one is needed
 * Invalid requests stop here and never reach the service or the database.
 */
export function validateSong(mode) {
  const partial = mode === 'update';

  return (req, res, next) => {
    const body = req.body;

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return next(new HttpError(400, 'Request body must be a JSON object'));
    }

    const details = [];

    // Protected field: the id is created by the database and can never be changed
    if ('id' in body) {
      details.push({ field: 'id', message: 'id is set by the database and cannot be sent or changed' });
    }

    for (const field of Object.keys(body)) {
      if (field !== 'id' && !ALLOWED_FIELDS.includes(field)) {
        details.push({ field, message: `Unknown field "${field}"` });
      }
    }

    for (const field of ALLOWED_FIELDS) {
      if (body[field] === undefined) {
        if (!partial) {
          details.push({ field, message: `${field} is required` });
        }
        continue;
      }
      const message = FIELD_RULES[field](body[field]);
      if (message) {
        details.push({ field, message });
      }
    }

    if (partial && !ALLOWED_FIELDS.some((field) => body[field] !== undefined)) {
      details.push({ field: null, message: `Send at least one of: ${ALLOWED_FIELDS.join(', ')}` });
    }

    if (details.length > 0) {
      return next(new HttpError(400, 'One or more fields are invalid', details));
    }
    next();
  };
}
