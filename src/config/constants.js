// Jerarquia de rols: VIEWER < USER < MANAGER < ADMIN < SUPER_ADMIN
const ROLES = {
  VIEWER:      { name: 'viewer',      level: 1 },
  USER:        { name: 'user',        level: 2 },
  MANAGER:     { name: 'manager',     level: 3 },
  ADMIN:       { name: 'admin',       level: 4 },
  SUPER_ADMIN: { name: 'super_admin', level: 5 }
};

// Límits de peticions per rol (req/min)
const RATE_LIMITS = {
  super_admin: 1000,
  admin:       500,
  manager:     200,
  user:        100,
  viewer:      50,
  default:     100
};

// Permisos del sistema
const PERMISSIONS = {
  // Tasks
  TASKS_READ:        'tasks:read',
  TASKS_READ_OWN:    'tasks:read_own',
  TASKS_CREATE:      'tasks:create',
  TASKS_UPDATE_OWN:  'tasks:update_own',
  TASKS_UPDATE:      'tasks:update',
  TASKS_DELETE_OWN:  'tasks:delete_own',
  TASKS_DELETE:      'tasks:delete',
  TASKS_ASSIGN:      'tasks:assign',
  TASKS_REVIEW:      'tasks:review',
  // Users
  USERS_VIEW:        'users:view',
  USERS_MANAGE:      'users:manage',
  // Roles
  ROLES_MANAGE:      'roles:manage',
  // Permissions
  PERMISSIONS_MANAGE:'permissions:manage',
  // Audit
  AUDIT_VIEW:        'audit:view',
  // Delegations
  DELEGATIONS_MANAGE:'delegations:manage',
  // System
  SYSTEM_CONFIGURE:  'system:configure',
  SYSTEM_BACKUP:     'system:backup'
};

module.exports = { ROLES, RATE_LIMITS, PERMISSIONS };
