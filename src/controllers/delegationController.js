const { validationResult } = require('express-validator');
const DelegatedPermission = require('../models/DelegatedPermission');
const Permission = require('../models/Permission');
const User = require('../models/User');
const { createDelegation, revokeDelegation } = require('../services/delegationService');

/**
 * GET /api/delegations
 */
exports.getAllDelegations = async (req, res) => {
  try {
    const delegations = await DelegatedPermission.find()
      .populate('fromUserId', 'firstName lastName email')
      .populate('toUserId', 'firstName lastName email')
      .populate('permission', 'name description category')
      .sort({ delegatedAt: -1 });

    res.status(200).json({ success: true, count: delegations.length, data: delegations.map(d => d.toJSON()) });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/delegations/:id
 */
exports.getDelegationById = async (req, res) => {
  try {
    const delegation = await DelegatedPermission.findById(req.params.id)
      .populate('fromUserId', 'firstName lastName email')
      .populate('toUserId', 'firstName lastName email')
      .populate('permission', 'name description category');

    if (!delegation) return res.status(404).json({ success: false, error: 'Delegació no trobada' });

    res.status(200).json({ success: true, data: delegation.toJSON() });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Delegació no trobada' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * POST /api/delegations
 */
exports.createDelegation = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { toUserId, permission: permissionInput, reason, daysValid } = req.body;

  try {
    if (daysValid <= 0) {
      return res.status(400).json({ success: false, error: 'Els dies de validesa han de ser positius' });
    }

    // Verifica usuari destí
    const toUser = await User.findById(toUserId);
    if (!toUser) return res.status(404).json({ success: false, error: 'Usuari destí no trobat' });

    // Cerca el permís per nom o ID
    let permDoc = null;
    if (typeof permissionInput === 'string' && permissionInput.includes(':')) {
      permDoc = await Permission.findOne({ name: permissionInput.toLowerCase() });
    } else {
      permDoc = await Permission.findById(permissionInput);
    }
    if (!permDoc) return res.status(404).json({ success: false, error: 'Permís no trobat' });

    // Comprova que qui delega té el permís
    const fromUserPerms = await req.user.getEffectivePermissions();
    if (!fromUserPerms.includes(permDoc.name)) {
      return res.status(403).json({ success: false, error: 'No pots delegar un permís que no tens' });
    }

    const delegation = await createDelegation(req.user._id, toUserId, permDoc._id, reason || '', daysValid, req);

    await delegation.populate('permission', 'name description');
    await delegation.populate('toUserId', 'firstName lastName email');

    res.status(201).json({ success: true, message: 'Delegació creada correctament', data: delegation.toJSON() });
  } catch (error) {
    if (error.message === 'Els dies de validesa han de ser positius') {
      return res.status(400).json({ success: false, error: error.message });
    }
    if (error.name === 'CastError') return res.status(400).json({ success: false, error: 'ID invàlid' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * PUT /api/delegations/:id  (actualitza reason o expiresAt)
 */
exports.updateDelegation = async (req, res) => {
  try {
    const delegation = await DelegatedPermission.findById(req.params.id);
    if (!delegation) return res.status(404).json({ success: false, error: 'Delegació no trobada' });

    if (delegation.fromUserId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'No pots modificar aquesta delegació' });
    }

    if (req.body.reason !== undefined) delegation.reason = req.body.reason;
    if (req.body.daysValid) {
      delegation.expiresAt = new Date(Date.now() + req.body.daysValid * 24 * 60 * 60 * 1000);
      delegation.status = 'active';
    }

    await delegation.save();
    res.status(200).json({ success: true, message: 'Delegació actualitzada', data: delegation.toJSON() });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Delegació no trobada' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * DELETE /api/delegations/:id
 */
exports.revokeDelegation = async (req, res) => {
  try {
    const delegation = await DelegatedPermission.findById(req.params.id);
    if (!delegation) return res.status(404).json({ success: false, error: 'Delegació no trobada' });

    const userLevel = req.user.role ? req.user.role.level : 0;
    if (delegation.fromUserId.toString() !== req.user._id.toString() && userLevel < 4) {
      return res.status(403).json({ success: false, error: 'No pots revocar aquesta delegació' });
    }

    await revokeDelegation(req.params.id, req.user._id, req);

    res.status(200).json({ success: true, message: 'Delegació revocada correctament', data: {} });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Delegació no trobada' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/delegations/user/:userId
 */
exports.getUserDelegations = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ success: false, error: 'Usuari no trobat' });

    const received = await DelegatedPermission.find({ toUserId: req.params.userId })
      .populate('fromUserId', 'firstName lastName email')
      .populate('permission', 'name description')
      .sort({ delegatedAt: -1 });

    const sent = await DelegatedPermission.find({ fromUserId: req.params.userId })
      .populate('toUserId', 'firstName lastName email')
      .populate('permission', 'name description')
      .sort({ delegatedAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        userId: req.params.userId,
        received: received.map(d => d.toJSON()),
        sent: sent.map(d => d.toJSON())
      }
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};
