const { validationResult } = require('express-validator');
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const User = require('../models/User');
const { detectCycle } = require('../services/permissionService');

/**
 * GET /api/roles
 */
exports.getAllRoles = async (req, res) => {
  try {
    const roles = await Role.find()
      .populate('permissions')
      .populate('parentRole', 'name level')
      .sort({ level: 1 });

    res.status(200).json({
      success: true,
      count: roles.length,
      data: roles.map(r => ({
        id: r._id,
        name: r.name,
        level: r.level,
        description: r.description,
        isSystemRole: r.isSystemRole,
        isActive: r.isActive,
        parentRole: r.parentRole ? { id: r.parentRole._id, name: r.parentRole.name, level: r.parentRole.level } : null,
        permissions: r.permissions.map(p => ({ id: p._id, name: p.name, description: p.description })),
        createdAt: r.createdAt
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/roles/:id
 */
exports.getRoleById = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id)
      .populate('permissions')
      .populate('parentRole', 'name level');

    if (!role) return res.status(404).json({ success: false, error: 'Rol no trobat' });

    res.status(200).json({
      success: true,
      data: {
        id: role._id,
        name: role.name,
        level: role.level,
        description: role.description,
        isSystemRole: role.isSystemRole,
        isActive: role.isActive,
        parentRole: role.parentRole ? { id: role.parentRole._id, name: role.parentRole.name } : null,
        permissions: role.permissions.map(p => ({ id: p._id, name: p.name, description: p.description })),
        createdAt: role.createdAt
      }
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Rol no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * POST /api/roles
 */
exports.createRole = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { name, level, parentRole, permissions, description } = req.body;

  try {
    const existing = await Role.findOne({ name: name.toLowerCase() });
    if (existing) return res.status(400).json({ success: false, error: 'Ja existeix un rol amb aquest nom' });

    // Valida parentRole
    if (parentRole) {
      const parent = await Role.findById(parentRole);
      if (!parent) return res.status(400).json({ success: false, error: 'El rol pare no existeix' });

      // Valida que el nivell sigui coherent (fill > pare)
      if (level <= parent.level) {
        return res.status(400).json({ success: false, error: 'El nivell del rol fill ha de ser major que el del pare' });
      }
    }

    // Valida permisos
    let validPerms = [];
    if (permissions && permissions.length > 0) {
      validPerms = await Permission.find({ _id: { $in: permissions } });
      if (validPerms.length !== permissions.length) {
        return res.status(400).json({ success: false, error: 'Un o més permisos no existeixen' });
      }
    }

    const role = await Role.create({
      name: name.toLowerCase(),
      level,
      parentRole: parentRole || null,
      permissions: validPerms.map(p => p._id),
      description: description || '',
      isSystemRole: false
    });

    await role.populate('permissions');
    await role.populate('parentRole', 'name level');

    res.status(201).json({
      success: true,
      message: 'Rol creat correctament',
      data: {
        id: role._id,
        name: role.name,
        level: role.level,
        description: role.description,
        parentRole: role.parentRole ? { id: role.parentRole._id, name: role.parentRole.name } : null,
        permissions: role.permissions.map(p => ({ id: p._id, name: p.name })),
        createdAt: role.createdAt
      }
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ success: false, error: 'ID invàlid' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * PUT /api/roles/:id
 */
exports.updateRole = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { name, level, parentRole, permissions, description, isActive } = req.body;

  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ success: false, error: 'Rol no trobat' });

    // No es pot canviar el nom dels rols del sistema
    if (role.isSystemRole && name && name.toLowerCase() !== role.name) {
      return res.status(403).json({ success: false, error: 'No pots renombrar un rol del sistema' });
    }

    if (name) {
      const existingName = await Role.findOne({ name: name.toLowerCase(), _id: { $ne: role._id } });
      if (existingName) return res.status(400).json({ success: false, error: 'Ja existeix un rol amb aquest nom' });
      role.name = name.toLowerCase();
    }

    if (level !== undefined) role.level = level;
    if (description !== undefined) role.description = description;
    if (isActive !== undefined) role.isActive = isActive;

    if (parentRole !== undefined) {
      if (parentRole === null) {
        role.parentRole = null;
      } else {
        const hasCycle = await detectCycle(role._id, parentRole);
        if (hasCycle) return res.status(400).json({ success: false, error: 'Jerarquia invàlida: cicle detectat' });
        role.parentRole = parentRole;
      }
    }

    if (permissions) {
      const validPerms = await Permission.find({ _id: { $in: permissions } });
      if (validPerms.length !== permissions.length) {
        return res.status(400).json({ success: false, error: 'Un o més permisos no existeixen' });
      }
      role.permissions = permissions;
    }

    await role.save();
    await role.populate('permissions');

    res.status(200).json({
      success: true,
      message: 'Rol actualitzat correctament',
      data: { id: role._id, name: role.name, level: role.level, description: role.description, permissions: role.permissions.map(p => ({ id: p._id, name: p.name })) }
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Rol no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * DELETE /api/roles/:id
 */
exports.deleteRole = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ success: false, error: 'Rol no trobat' });
    if (role.isSystemRole) return res.status(403).json({ success: false, error: 'No pots eliminar un rol del sistema' });

    // Reassigna usuaris al rol "user"
    const defaultRole = await Role.findOne({ name: 'user' });
    if (defaultRole) {
      await User.updateMany({ role: role._id }, { $set: { role: defaultRole._id } });
    }

    await role.deleteOne();

    res.status(200).json({ success: true, message: 'Rol eliminat correctament', data: {} });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Rol no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/roles/:id/hierarchy
 */
exports.getRoleHierarchy = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ success: false, error: 'Rol no trobat' });

    const hierarchy = await role.getHierarchy();

    res.status(200).json({
      success: true,
      data: { roleId: role._id, roleName: role.name, hierarchy }
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Rol no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/roles/:id/permissions
 */
exports.getRolePermissions = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id).populate('permissions');
    if (!role) return res.status(404).json({ success: false, error: 'Rol no trobat' });

    const ownPermissions = role.permissions.map(p => ({ id: p._id, name: p.name, description: p.description, category: p.category, inherited: false }));
    const allPermissions = await role.getAllPermissions();
    const inheritedPermissions = allPermissions
      .filter(p => !role.permissions.some(op => op._id.toString() === p._id.toString()))
      .map(p => ({ id: p._id, name: p.name, description: p.description, category: p.category, inherited: true }));

    res.status(200).json({
      success: true,
      data: {
        roleId: role._id,
        roleName: role.name,
        ownPermissions,
        inheritedPermissions,
        allPermissions: [...ownPermissions, ...inheritedPermissions]
      }
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Rol no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};
