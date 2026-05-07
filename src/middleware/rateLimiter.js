const rateLimit = require('express-rate-limit');
const { RATE_LIMITS } = require('../config/constants');

/**
 * Rate limiter dinàmic per rol
 * Limits: SUPER_ADMIN=1000, ADMIN=500, MANAGER=200, USER=100, VIEWER=50
 */
const rateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minut
  max: (req) => {
    const roleName = req.roleName || (req.user && req.user.role ? req.user.role.name : 'default');
    return RATE_LIMITS[roleName] || RATE_LIMITS.default;
  },
  keyGenerator: (req) => {
    return req.user ? req.user._id.toString() : req.ip;
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const roleName = req.roleName || 'user';
    const limit = RATE_LIMITS[roleName] || RATE_LIMITS.default;
    res.status(429).json({
      success: false,
      error: 'Too Many Requests',
      message: `Has superat el límit de ${limit} peticions per minut per al teu rol`,
      code: 'RATE_LIMIT_EXCEEDED'
    });
  },
  skip: (req) => {
    // No aplica rate limiting a la ruta de login/register
    return false;
  }
});

/**
 * Rate limiter general per a rutes públiques (login, register)
 */
const publicRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minuts
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: 'Too Many Requests',
      message: 'Massa intents. Torna a intentar-ho en 15 minuts.',
      code: 'RATE_LIMIT_EXCEEDED'
    });
  }
});

module.exports = { rateLimiter, publicRateLimiter };
