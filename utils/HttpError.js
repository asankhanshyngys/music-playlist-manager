// An error that already knows which HTTP status it should become.
// Services throw it, the error handler turns it into a JSON response.
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
