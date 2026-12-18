// An error that carries the HTTP status code to send back,
// e.g. throw new HttpError(404, 'Product not found.')
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}
