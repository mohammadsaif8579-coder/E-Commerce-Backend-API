export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;

  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: error.message });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier.' });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: 'A record with these details already exists.' });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) {
    console.error('Request failed:', error);
  }
  return res.status(status).json({
    message: status >= 500 ? 'The server could not complete the request.' : error.message,
  });
}
