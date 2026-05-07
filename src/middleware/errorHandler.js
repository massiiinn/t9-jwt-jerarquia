/**
 * Middleware global de gestió d'errors
 */
const errorHandler = (err, req, res, next) => {
  console.error('❌ Error:', err.message);

  // Error de validació de Mongoose
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ success: false, error: 'Error de validació', details: errors });
  }

  // Error de duplicat (unique constraint)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({ success: false, error: `El camp '${field}' ja existeix` });
  }

  // Error de CastError (ID invàlid)
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, error: 'ID invàlid' });
  }

  // Error JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, error: 'Token invàlid' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, error: 'Token expirat', code: 'TOKEN_EXPIRED' });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    error: err.message || 'Error intern del servidor'
  });
};

module.exports = errorHandler;
