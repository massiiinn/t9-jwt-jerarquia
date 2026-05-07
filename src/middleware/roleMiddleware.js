const { getEffectivePermissions } = require('../services/permissionService');

/**
 * Middleware per comprovar permisos
 * Ús: checkPermission('tasks:create')
 */
const checkPermission = (requiredPermission) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'No autenticat' });
      }

      const permissions = await getEffectivePermissions(req.user);

      if (!permissions.includes(requiredPermission)) {
        return res.status(403).json({
          success: false,
          error: `No tens el permís: ${requiredPermission}`,
          code: 'FORBIDDEN'
        });
      }

      next();
    } catch (error) {
      console.error('roleMiddleware error:', error.message);
      res.status(500).json({ success: false, error: 'Error del servidor' });
    }
  };
};

/**
 * Middleware per comprovar nivell mínim de rol
 * Ús: requireLevel(3) → mínim MANAGER
 */
const requireLevel = (minLevel) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'No autenticat' });
      }

      const userLevel = req.user.role ? req.user.role.level : 0;

      if (userLevel < minLevel) {
        return res.status(403).json({
          success: false,
          error: 'No tens el nivell de rol necessari',
          code: 'INSUFFICIENT_ROLE_LEVEL'
        });
      }

      next();
    } catch (error) {
      res.status(500).json({ success: false, error: 'Error del servidor' });
    }
  };
};

module.exports = { checkPermission, requireLevel };
