import { HttpError } from '../utils/HttpError.js';

// Used with router.route(...).all(...) for methods the endpoint does not support.
export function methodNotAllowed(allowedMethods) {
  return (req, res, next) => {
    res.set('Allow', allowedMethods.join(', '));
    next(new HttpError(405, `Method ${req.method} is not allowed on ${req.originalUrl}`));
  };
}
