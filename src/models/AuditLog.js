const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    required: true,
    trim: true
  },
  resource: {
    type: String,
    trim: true,
    default: null
  },
  resourceType: {
    type: String,
    trim: true,
    lowercase: true,
    enum: ['task', 'user', 'role', 'permission', 'delegation', 'auth', 'other'],
    default: 'other'
  },
  status: {
    type: String,
    enum: ['success', 'error'],
    default: 'success'
  },
  changes: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  errorMessage: {
    type: String,
    trim: true,
    default: null
  },
  ipAddress: {
    type: String,
    trim: true,
    default: 'unknown'
  },
  userAgent: {
    type: String,
    trim: true,
    default: 'unknown'
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  duration: {
    type: Number, // ms
    default: 0
  }
}, { timestamps: false });

AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });
AuditLogSchema.index({ status: 1 });

/**
 * Crea un registre d'auditoria
 */
AuditLogSchema.statics.log = async function (userId, action, resource, resourceType, status, changes, req, duration = 0) {
  try {
    const ipAddress = req ? (req.ip || req.connection?.remoteAddress || 'unknown') : 'system';
    const userAgent = req ? (req.get('user-agent') || 'unknown') : 'system';
    return await this.create({ userId, action, resource, resourceType, status, changes, ipAddress, userAgent, duration });
  } catch (err) {
    console.error('Error creant log:', err.message);
    return null;
  }
};

/**
 * Estadístiques d'auditoria
 */
AuditLogSchema.statics.getStats = async function () {
  const total = await this.countDocuments();
  const success = await this.countDocuments({ status: 'success' });
  const errors = await this.countDocuments({ status: 'error' });

  const topActions = await this.aggregate([
    { $group: { _id: '$action', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
    { $project: { action: '$_id', count: 1, _id: 0 } }
  ]);

  const topUsers = await this.aggregate([
    { $group: { _id: '$userId', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    { $project: { userId: '$_id', userName: { $concat: [{ $ifNull: ['$user.firstName', ''] }, ' ', { $ifNull: ['$user.lastName', ''] }] }, userEmail: '$user.email', count: 1, _id: 0 } }
  ]);

  return {
    totalActions: total,
    successCount: success,
    errorCount: errors,
    successRate: total > 0 ? parseFloat(((success / total) * 100).toFixed(2)) : 0,
    topActions,
    topUsers
  };
};

AuditLogSchema.methods.toJSON = function () {
  const obj = this.toObject();
  obj.id = obj._id;
  delete obj._id;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('AuditLog', AuditLogSchema);
