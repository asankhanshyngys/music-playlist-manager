import { HttpError } from '../utils/HttpError.js';

const MAX_ID = 2147483647; // the biggest PostgreSQL INTEGER

// Checks :id before it reaches the database.
export function validateId(req, res, next) {
  const { id } = req.params;
  if (!/^\d+$/.test(id)) {
    return next(new HttpError(400, 'Song id must be a whole number'));
  }
  if (Number(id) > MAX_ID) {
    // A valid number, but no record can have this id
    return next(new HttpError(404, `Song with id ${id} does not exist`));
  }
  next();
}
