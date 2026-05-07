module.exports = {
  accessSecret: process.env.JWT_ACCESS_SECRET || 'access_secret_default',
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'refresh_secret_default',
  accessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  refreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  accessExpiresSeconds: 15 * 60,       // 900 segons
  refreshExpiresSeconds: 7 * 24 * 3600 // 604800 segons
};
