import { HttpError } from '../lib/httpError.js';

export function notFound(req, res) {
  res.status(404).json({ error: 'Not found.' });
}

// The last middleware: turns any error into a JSON response.
// Unexpected errors are logged on the server, but their details are never
// sent to the browser, because they can reveal how the system works inside.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof HttpError) {
    const body = { error: error.message };
    if (error.details) {
      body.details = error.details;
    }
    res.status(error.status).json(body);
    return;
  }

  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'The request body must be valid JSON.' });
    return;
  }

  if (error.type === 'entity.too.large') {
    res.status(413).json({ error: 'The request is too large.' });
    return;
  }

  console.error(error);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again later.' });
}
