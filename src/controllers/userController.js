const User = require('../models/User');
const Task = require('../models/Task');
const DelegatedPermission = require('../models/DelegatedPermission');
const { getEffectivePermissions } = require('../services/permissionService');

/**
 * GET /api/users
 */
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .populate({ path: 'role', select: 'name level description' })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users.map(u => u.toJSON())
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/users/:id
 */
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate({ path: 'role', populate: { path: 'permissions' } });

    if (!user) {
      return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    }

    res.status(200).json({ success: true, data: user.toJSON() });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    }
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * PUT /api/users/:id
 */
exports.updateUser = async (req, res) => {
  try {
    const { firstName, lastName, email, isActive } = req.body;

    // Un usuari només pot modificar-se a si mateix, tret que sigui admin
    const userLevel = req.user.role ? req.user.role.level : 0;
    if (req.params.id !== req.user._id.toString() && userLevel < 4) {
      return res.status(403).json({ success: false, error: 'No pots modificar altres usuaris' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    }

    // Comprova email duplicat
    if (email && email !== user.email) {
      const exists = await User.findOne({ email });
      if (exists) {
        return res.status(400).json({ success: false, error: 'Email ja en ús' });
      }
      user.email = email;
    }

    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (isActive !== undefined && userLevel >= 4) user.isActive = isActive;

    await user.save();

    res.status(200).json({ success: true, message: 'Usuari actualitzat', data: user.toJSON() });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    }
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * DELETE /api/users/:id
 */
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, error: 'No pots eliminar-te a tu mateix' });
    }

    await Task.deleteMany({ user: user._id });
    await user.deleteOne();

    res.status(200).json({ success: true, message: 'Usuari eliminat correctament', data: {} });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    }
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/users/:id/permissions
 */
exports.getUserPermissions = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate({ path: 'role', populate: { path: 'permissions' } });

    if (!user) {
      return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    }

    // Permisos del rol (amb herència)
    let rolePermissions = [];
    if (user.role) {
      const allPerms = await user.role.getAllPermissions();
      rolePermissions = allPerms.map(p => ({ id: p._id, name: p.name, description: p.description, category: p.category }));
    }

    // Permisos delegats actius
    const delegations = await DelegatedPermission.getActiveForUser(user._id);
    const delegatedPermissions = delegations
      .filter(d => d.permission)
      .map(d => ({
        id: d.permission._id,
        name: d.permission.name,
        description: d.permission.description,
        delegatedBy: d.fromUserId,
        expiresAt: d.expiresAt
      }));

    const allPermissionNames = [...new Set([
      ...rolePermissions.map(p => p.name),
      ...delegatedPermissions.map(p => p.name)
    ])];

    res.status(200).json({
      success: true,
      data: {
        userId: user._id,
        userName: `${user.firstName} ${user.lastName}`.trim(),
        userEmail: user.email,
        role: user.role ? { id: user.role._id, name: user.role.name, level: user.role.level } : null,
        rolePermissions,
        delegatedPermissions,
        allPermissions: allPermissionNames
      }
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    }
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};
