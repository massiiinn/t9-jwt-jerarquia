const AuditLog = require('../models/AuditLog');

/**
 * Registra una acció al log d'auditoria
 */
const logAction = async (userId, action, resource, resourceType, changes, status, req, duration) => {
  return await AuditLog.log(userId, action, resource, resourceType, status, changes, req, duration);
};

/**
 * Registra un error al log d'auditoria
 */
const logError = async (userId, action, resource, resourceType, errorMessage, req) => {
  return await AuditLog.log(userId, action, resource, resourceType, 'error', { errorMessage }, req, 0);
};

module.exports = { logAction, logError };
