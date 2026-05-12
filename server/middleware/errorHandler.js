/**
 * middleware/errorHandler.js
 * ─────────────────────────────────────────────────────────
 * Global Express error-handling middleware.
 * Must have FOUR parameters for Express to recognise it as an
 * error handler rather than a normal middleware.
 *
 * Usage: app.use(errorHandler) — registered LAST in index.js
 */

function errorHandler(err, req, res, next) {  // eslint-disable-line no-unused-vars
  const statusCode = err.statusCode || 500;
  const message    = err.message    || 'Internal Server Error';

  // Log to console in development only
  if (process.env.NODE_ENV !== 'production') {
    console.error(`[ERROR] ${req.method} ${req.path} → ${statusCode}: ${message}`);
    if (err.stack) console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    error:   message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}

module.exports = errorHandler;
