const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');

/**
 * Genera un Access Token (15 minuts)
 */
const generateAccessToken = (userId, roleId, roleName) => {
  return jwt.sign(
    { userId, roleId, roleName, tokenType: 'access' },
    jwtConfig.accessSecret,
    { expiresIn: jwtConfig.accessExpires }
  );
};

/**
 * Genera un Refresh Token (7 dies)
 */
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId, tokenType: 'refresh' },
    jwtConfig.refreshSecret,
    { expiresIn: jwtConfig.refreshExpires }
  );
};

/**
 * Verifica un Access Token
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, jwtConfig.accessSecret);
};

/**
 * Verifica un Refresh Token
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, jwtConfig.refreshSecret);
};

/**
 * Decodifica un token sense verificar (per obtenir expiresAt)
 */
const decodeToken = (token) => {
  return jwt.decode(token);
};

/**
 * Obté la data d'expiració d'un token
 */
const getTokenExpiry = (token) => {
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) return new Date();
  return new Date(decoded.exp * 1000);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken,
  getTokenExpiry,
  accessExpiresIn: jwtConfig.accessExpiresSeconds,
  refreshExpiresIn: jwtConfig.refreshExpiresSeconds
};
