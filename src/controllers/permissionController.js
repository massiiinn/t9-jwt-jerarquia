const { validationResult } = require('express-validator');
const Permission = require('../models/Permission');
const Role = require('../models/Role');

/**
 * GET /api/permissions
 */
exports.getAllPermissions = async (req, res) => {
  try {
    const permissions = await Permission.find().sort({ category: 1, name: 1 });

    const grouped = permissions.reduce((acc, p) => {
      if (!acc[p.category]) acc[p.category] = [];
      acc[p.category].push(p.toJSON());
      return acc;
    }, {});

    res.status(200).json({ success: true, count: permissions.length, data: grouped });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/permissions/:id
 */
exports.getPermissionById = async (req, res) => {
  try {
    const permission = await Permission.findById(req.params.id);
    if (!permission) return res.status(404).json({ success: false, error: 'Permís no trobat' });
    res.status(200).json({ success: true, data: permission.toJSON() });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Permís no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * POST /api/permissions
 */
exports.createPermission = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { name, description, category } = req.body;

  try {
    const existing = await Permission.findOne({ name: name.toLowerCase() });
    if (existing) return res.status(400).json({ success: false, error: 'Ja existeix un permís amb aquest nom' });

    const permission = await Permission.create({ name: name.toLowerCase(), description, category: category.toLowerCase(), isSystemPermission: false });

    res.status(201).json({ success: true, message: 'Permís creat correctament', data: permission.toJSON() });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * PUT /api/permissions/:id
 */
exports.updatePermission = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const permission = await Permission.findById(req.params.id);
    if (!permission) return res.status(404).json({ success: false, error: 'Permís no trobat' });

    if (permission.isSystemPermission && req.body.name) {
      return res.status(403).json({ success: false, error: 'No pots modificar el nom d\'un permís del sistema' });
    }

    if (req.body.description) permission.description = req.body.description;
    if (req.body.name && !permission.isSystemPermission) {
      const existing = await Permission.findOne({ name: req.body.name.toLowerCase(), _id: { $ne: permission._id } });
      if (existing) return res.status(400).json({ success: false, error: 'Ja existeix un permís amb aquest nom' });
      permission.name = req.body.name.toLowerCase();
    }

    await permission.save();
    res.status(200).json({ success: true, message: 'Permís actualitzat', data: permission.toJSON() });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Permís no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * DELETE /api/permissions/:id
 */
exports.deletePermission = async (req, res) => {
  try {
    const permission = await Permission.findById(req.params.id);
    if (!permission) return res.status(404).json({ success: false, error: 'Permís no trobat' });
    if (permission.isSystemPermission) return res.status(403).json({ success: false, error: 'No pots eliminar un permís del sistema' });

    // Elimina el permís de tots els rols que el tinguin
    await Role.updateMany({ permissions: permission._id }, { $pull: { permissions: permission._id } });
    await permission.deleteOne();

    res.status(200).json({ success: true, message: 'Permís eliminat correctament', data: {} });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Permís no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};
