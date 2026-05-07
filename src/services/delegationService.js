const DelegatedPermission = require('../models/DelegatedPermission');
const User = require('../models/User');
const auditService = require('./auditService');

/**
 * Crea una nova delegació de permís
 */
const createDelegation = async (fromUserId, toUserId, permissionId, reason, daysValid, req) => {
  if (daysValid <= 0) {
    throw new Error('Els dies de validesa han de ser positius');
  }

  const expiresAt = new Date(Date.now() + daysValid * 24 * 60 * 60 * 1000);

  const delegation = await DelegatedPermission.create({
    fromUserId,
    toUserId,
    permission: permissionId,
    reason,
    expiresAt,
    status: 'active'
  });

  await auditService.logAction(
    fromUserId,
    'permission:delegate',
    toUserId.toString(),
    'delegation',
    { permissionId, daysValid, reason },
    'success',
    req
  );

  return delegation;
};

/**
 * Revoca una delegació
 */
const revokeDelegation = async (delegationId, userId, req) => {
  const delegation = await DelegatedPermission.findById(delegationId);
  if (!delegation) throw new Error('Delegació no trobada');

  delegation.status = 'revoked';
  delegation.revokedAt = new Date();
  await delegation.save();

  await auditService.logAction(
    userId,
    'permission:revoke',
    delegationId.toString(),
    'delegation',
    {},
    'success',
    req
  );

  return delegation;
};

module.exports = { createDelegation, revokeDelegation };
