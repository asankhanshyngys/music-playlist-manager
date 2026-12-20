import { HttpError } from '../utils/HttpError.js';

// Runs when no route matched.
// API paths get a JSON error, other paths get a simple HTML page.
export function notFound(req, res, next) {
  if (req.path.startsWith('/api')) {
    return next(new HttpError(404, `Route ${req.method} ${req.path} does not exist`));
  }
  res.status(404).type('html').send('<h1>404 Not Found</h1><p><a href="/">Back to the playlist</a></p>');
}
