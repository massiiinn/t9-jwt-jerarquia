const AuditLog = require('../models/AuditLog');
const User = require('../models/User');

/**
 * GET /api/audit/logs
 */
exports.getAuditLogs = async (req, res) => {
  try {
    const { userId, action, startDate, endDate, status, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (userId) filter.userId = userId;
    if (action) filter.action = action;
    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await AuditLog.countDocuments(filter);
    const logs = await AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate('userId', 'firstName lastName email');

    const formatted = logs.map(log => ({
      id: log._id,
      userId: log.userId?._id,
      userName: log.userId ? `${log.userId.firstName} ${log.userId.lastName}`.trim() : 'Unknown',
      userEmail: log.userId?.email,
      action: log.action,
      resource: log.resource,
      resourceType: log.resourceType,
      status: log.status,
      changes: log.changes,
      errorMessage: log.errorMessage,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      duration: log.duration,
      timestamp: log.timestamp
    }));

    res.status(200).json({
      success: true,
      count: formatted.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: formatted
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/audit/logs/:id
 */
exports.getAuditLogById = async (req, res) => {
  try {
    const log = await AuditLog.findById(req.params.id).populate('userId', 'firstName lastName email');
    if (!log) return res.status(404).json({ success: false, error: 'Log no trobat' });

    res.status(200).json({
      success: true,
      data: {
        id: log._id,
        userId: log.userId?._id,
        userName: log.userId ? `${log.userId.firstName} ${log.userId.lastName}`.trim() : 'Unknown',
        userEmail: log.userId?.email,
        action: log.action,
        resource: log.resource,
        resourceType: log.resourceType,
        status: log.status,
        changes: log.changes,
        errorMessage: log.errorMessage,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        duration: log.duration,
        timestamp: log.timestamp
      }
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Log no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/audit/stats
 */
exports.getAuditStats = async (req, res) => {
  try {
    const stats = await AuditLog.getStats();
    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/audit/stats/user/:userId
 */
exports.getUserAuditStats = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ success: false, error: 'Usuari no trobat' });

    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await AuditLog.countDocuments({ userId: req.params.userId });
    const logs = await AuditLog.find({ userId: req.params.userId })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    res.status(200).json({
      success: true,
      user: { id: user._id, firstName: user.firstName, lastName: user.lastName, email: user.email },
      count: logs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: logs.map(l => l.toJSON())
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/audit/export
 */
exports.exportAuditLogs = async (req, res) => {
  try {
    const { userId, action, startDate, endDate, status } = req.query;

    const filter = {};
    if (userId) filter.userId = userId;
    if (action) filter.action = action;
    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    const logs = await AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .populate('userId', 'firstName lastName email')
      .lean();

    const headers = ['ID', 'User ID', 'User Name', 'User Email', 'Action', 'Resource', 'Resource Type', 'Status', 'Changes', 'Error', 'IP', 'Duration (ms)', 'Timestamp'].join(',');
    const rows = logs.map(log => [
      log._id,
      log.userId?._id || '',
      `${log.userId?.firstName || ''} ${log.userId?.lastName || ''}`.trim(),
      log.userId?.email || '',
      log.action,
      log.resource || '',
      log.resourceType || '',
      log.status,
      JSON.stringify(log.changes || {}).replace(/,/g, ';'),
      log.errorMessage || '',
      log.ipAddress || '',
      log.duration || 0,
      new Date(log.timestamp).toISOString()
    ].join(','));

    const csv = [headers, ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=audit-logs.csv');
    res.status(200).send(csv);
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};
