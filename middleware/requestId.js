import { randomUUID } from 'node:crypto';

// Gives every request a unique id. It is sent back in the X-Request-Id header
// and in error responses, so an error can be matched with the terminal output.
export function requestId(req, res, next) {
  req.id = randomUUID();
  res.set('X-Request-Id', req.id);
  next();
}
