const jwtService = require('../services/jwtService');
const TokenBlacklist = require('../models/TokenBlacklist');
const User = require('../models/User');

/**
 * Middleware d'autenticació:
 * 1. Extreu el token del header Authorization
 * 2. Verifica la signatura
 * 3. Comprova que no estigui en blacklist
 * 4. Carrega l'usuari a req.user
 */
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Token no proporcionat',
        code: 'NO_TOKEN'
      });
    }

    const token = authHeader.split(' ')[1];

    // Verifica signatura i expiració
    let decoded;
    try {
      decoded = jwtService.verifyAccessToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token expirat',
          code: 'TOKEN_EXPIRED'
        });
      }
      return res.status(401).json({
        success: false,
        error: 'Token inválid',
        code: 'INVALID_TOKEN'
      });
    }

    // Comprova blacklist
    const isBlacklisted = await TokenBlacklist.isBlacklisted(token);
    if (isBlacklisted) {
      return res.status(401).json({
        success: false,
        error: 'Token revocat',
        code: 'TOKEN_REVOKED'
      });
    }

    // Carrega l'usuari
    const user = await User.findById(decoded.userId).populate({
      path: 'role',
      populate: { path: 'permissions' }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        error: 'Usuari no trobat o inactiu',
        code: 'USER_NOT_FOUND'
      });
    }

    // Adjunta info al request
    req.user = user;
    req.token = token;
    req.roleName = user.role ? user.role.name : 'user';

    next();
  } catch (error) {
    console.error('Auth middleware error:', error.message);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

module.exports = authMiddleware;
