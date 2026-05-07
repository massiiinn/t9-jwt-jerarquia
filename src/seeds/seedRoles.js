const Permission = require('../models/Permission');
const Role = require('../models/Role');

/**
 * Seed: crea els 5 rols jeràrquics i els permisos del sistema si no existeixen
 * VIEWER (1) → USER (2) → MANAGER (3) → ADMIN (4) → SUPER_ADMIN (5)
 */
const seedRoles = async () => {
  try {
    // ── Permisos del sistema ──────────────────────────────────────
    const permissionsData = [
      // Tasks
      { name: 'tasks:read',        description: 'Llegir totes les tasques',         category: 'tasks' },
      { name: 'tasks:read_own',    description: 'Llegir les pròpies tasques',        category: 'tasks' },
      { name: 'tasks:create',      description: 'Crear tasques',                    category: 'tasks' },
      { name: 'tasks:update_own',  description: 'Actualitzar les pròpies tasques',  category: 'tasks' },
      { name: 'tasks:update',      description: 'Actualitzar qualsevol tasca',      category: 'tasks' },
      { name: 'tasks:delete_own',  description: 'Eliminar les pròpies tasques',     category: 'tasks' },
      { name: 'tasks:delete',      description: 'Eliminar qualsevol tasca',         category: 'tasks' },
      { name: 'tasks:assign',      description: 'Assignar tasques a usuaris',       category: 'tasks' },
      { name: 'tasks:review',      description: 'Revisar tasques',                  category: 'tasks' },
      // Users
      { name: 'users:view',        description: 'Veure la llista d\'usuaris',       category: 'users' },
      { name: 'users:manage',      description: 'Gestionar usuaris',                category: 'users' },
      // Roles
      { name: 'roles:manage',      description: 'Gestionar rols',                   category: 'roles' },
      // Permissions
      { name: 'permissions:manage',description: 'Gestionar permisos',               category: 'permissions' },
      // Audit
      { name: 'audit:view',        description: 'Veure logs d\'auditoria',          category: 'audit' },
      // Delegations
      { name: 'delegations:manage',description: 'Gestionar delegacions',            category: 'delegations' },
      // System
      { name: 'system:configure',  description: 'Configurar el sistema',            category: 'system' },
      { name: 'system:backup',     description: 'Fer còpies de seguretat',          category: 'system' }
    ];

    const createdPerms = {};
    for (const pd of permissionsData) {
      let perm = await Permission.findOne({ name: pd.name });
      if (!perm) {
        perm = await Permission.create({ ...pd, isSystemPermission: true });
      }
      createdPerms[pd.name] = perm._id;
    }

    // ── Rols jeràrquics ──────────────────────────────────────────
    // VIEWER (level 1) - sense parent
    let viewer = await Role.findOne({ name: 'viewer' });
    if (!viewer) {
      viewer = await Role.create({
        name: 'viewer', level: 1, parentRole: null, isSystemRole: true,
        description: 'Pot llegir les seves pròpies tasques',
        permissions: [createdPerms['tasks:read_own']]
      });
      console.log('✅ Rol VIEWER creat');
    }

    // USER (level 2) - hereta de VIEWER
    let user = await Role.findOne({ name: 'user' });
    if (!user) {
      user = await Role.create({
        name: 'user', level: 2, parentRole: viewer._id, isSystemRole: true,
        description: 'Pot crear i gestionar les seves pròpies tasques',
        permissions: [createdPerms['tasks:create'], createdPerms['tasks:update_own'], createdPerms['tasks:delete_own']]
      });
      console.log('✅ Rol USER creat');
    }

    // MANAGER (level 3) - hereta de USER
    let manager = await Role.findOne({ name: 'manager' });
    if (!manager) {
      manager = await Role.create({
        name: 'manager', level: 3, parentRole: user._id, isSystemRole: true,
        description: 'Pot gestionar tasques i veure usuaris',
        permissions: [createdPerms['tasks:assign'], createdPerms['tasks:review'], createdPerms['users:view'], createdPerms['delegations:manage']]
      });
      console.log('✅ Rol MANAGER creat');
    }

    // ADMIN (level 4) - hereta de MANAGER
    let admin = await Role.findOne({ name: 'admin' });
    if (!admin) {
      admin = await Role.create({
        name: 'admin', level: 4, parentRole: manager._id, isSystemRole: true,
        description: 'Pot gestionar usuaris, rols, permisos i auditoria',
        permissions: [
          createdPerms['users:manage'], createdPerms['roles:manage'],
          createdPerms['permissions:manage'], createdPerms['audit:view'],
          createdPerms['tasks:read'], createdPerms['tasks:update'], createdPerms['tasks:delete']
        ]
      });
      console.log('✅ Rol ADMIN creat');
    }

    // SUPER_ADMIN (level 5) - hereta de ADMIN
    let superAdmin = await Role.findOne({ name: 'super_admin' });
    if (!superAdmin) {
      superAdmin = await Role.create({
        name: 'super_admin', level: 5, parentRole: admin._id, isSystemRole: true,
        description: 'Accés total al sistema',
        permissions: [createdPerms['system:configure'], createdPerms['system:backup']]
      });
      console.log('✅ Rol SUPER_ADMIN creat');
    }

    console.log('✅ Seeds de rols i permisos executats correctament');
  } catch (error) {
    console.error('❌ Error en seeds:', error.message);
  }
};

module.exports = seedRoles;
