const Role = require('../models/Role');
const DelegatedPermission = require('../models/DelegatedPermission');

/**
 * Obté tots els permisos efectius d'un usuari
 * (permisos del rol + heretats + delegats actius)
 */
const getEffectivePermissions = async (user) => {
  let permNames = [];

  if (user.role) {
    const roleDoc = await Role.findById(user.role);
    if (roleDoc) {
      const allPerms = await roleDoc.getAllPermissions();
      permNames = allPerms.map(p => p.name);
    }
  }

  // Permisos delegats actius
  const delegations = await DelegatedPermission.getActiveForUser(user._id);
  const delegatedNames = delegations
    .filter(d => d.permission)
    .map(d => d.permission.name);

  permNames = [...new Set([...permNames, ...delegatedNames])];
  return permNames;
};

/**
 * Comprova si un usuari té un permís específic
 */
const hasPermission = async (user, permissionName) => {
  const perms = await getEffectivePermissions(user);
  return perms.includes(permissionName);
};

/**
 * Detecta cicles en la jerarquia de rols
 * Retorna true si hi ha cicle (invalid)
 */
const detectCycle = async (roleId, parentRoleId) => {
  if (!parentRoleId) return false;
  if (roleId.toString() === parentRoleId.toString()) return true;

  let current = await Role.findById(parentRoleId);
  const visited = new Set([roleId.toString()]);

  while (current) {
    if (visited.has(current._id.toString())) return true;
    visited.add(current._id.toString());
    if (!current.parentRole) break;
    current = await Role.findById(current.parentRole);
  }
  return false;
};

module.exports = { getEffectivePermissions, hasPermission, detectCycle };
