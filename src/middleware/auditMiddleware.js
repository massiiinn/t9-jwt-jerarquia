const AuditLog = require('../models/AuditLog');

/**
 * Middleware d'auditoria automàtic
 * Registra totes les peticions autenticades
 */
const auditMiddleware = (req, res, next) => {
  const startTime = Date.now();
  const originalSend = res.json.bind(res);

  res.json = function (body) {
    // Registra l'acció de forma asíncrona (no bloqueja la resposta)
    const duration = Date.now() - startTime;
    if (req.user) {
      const action = getActionFromRequest(req);
      const resourceType = getResourceType(req);
      const status = res.statusCode < 400 ? 'success' : 'error';
      const resource = req.params.id || req.params.userId || null;

      AuditLog.log(
        req.user._id,
        action,
        resource,
        resourceType,
        status,
        {},
        req,
        duration
      ).catch(err => console.error('Audit error:', err.message));
    }
    return originalSend(body);
  };

  next();
};

/**
 * Determina l'acció a partir del mètode i ruta HTTP
 */
const getActionFromRequest = (req) => {
  const method = req.method;
  const path = req.path.toLowerCase();

  if (path.includes('/tasks')) {
    if (method === 'POST') return 'tasks:create';
    if (method === 'GET') return 'tasks:read';
    if (method === 'PUT' || method === 'PATCH') return 'tasks:update';
    if (method === 'DELETE') return 'tasks:delete';
  }
  if (path.includes('/users')) {
    if (method === 'GET') return 'users:read';
    if (method === 'PUT') return 'users:update';
    if (method === 'DELETE') return 'users:delete';
  }
  if (path.includes('/roles')) {
    if (method === 'POST') return 'roles:create';
    if (method === 'GET') return 'roles:read';
    if (method === 'PUT') return 'roles:update';
    if (method === 'DELETE') return 'roles:delete';
  }
  if (path.includes('/permissions')) {
    if (method === 'POST') return 'permissions:create';
    if (method === 'GET') return 'permissions:read';
    if (method === 'PUT') return 'permissions:update';
    if (method === 'DELETE') return 'permissions:delete';
  }
  if (path.includes('/delegations')) {
    if (method === 'POST') return 'delegations:create';
    if (method === 'GET') return 'delegations:read';
    if (method === 'DELETE') return 'delegations:revoke';
  }
  if (path.includes('/audit')) return 'audit:read';
  return `${method.toLowerCase()}:${path}`;
};

const getResourceType = (req) => {
  const path = req.path.toLowerCase();
  if (path.includes('/tasks')) return 'task';
  if (path.includes('/users')) return 'user';
  if (path.includes('/roles')) return 'role';
  if (path.includes('/permissions')) return 'permission';
  if (path.includes('/delegations')) return 'delegation';
  if (path.includes('/audit')) return 'other';
  return 'other';
};

module.exports = auditMiddleware;
