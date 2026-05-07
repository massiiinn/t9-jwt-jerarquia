const mongoose = require('mongoose');

const DelegatedPermissionSchema = new mongoose.Schema({
  fromUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, "L'usuari origen és obligatori"]
  },
  toUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, "L'usuari destí és obligatori"]
  },
  permission: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Permission',
    required: [true, 'El permís és obligatori']
  },
  reason: {
    type: String,
    trim: true,
    default: ''
  },
  delegatedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: [true, 'La data de caducitat és obligatòria']
  },
  revokedAt: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'revoked'],
    default: 'active'
  }
}, { timestamps: true });

DelegatedPermissionSchema.index({ toUserId: 1, status: 1 });
DelegatedPermissionSchema.index({ fromUserId: 1 });
DelegatedPermissionSchema.index({ expiresAt: 1 });

/**
 * Comprova i actualitza l'estat de les delegacions expirades
 */
DelegatedPermissionSchema.statics.expireOld = async function () {
  const result = await this.updateMany(
    { status: 'active', expiresAt: { $lte: new Date() } },
    { $set: { status: 'expired' } }
  );
  return result.modifiedCount;
};

/**
 * Obté les delegacions actives d'un usuari
 */
DelegatedPermissionSchema.statics.getActiveForUser = async function (userId) {
  await this.updateMany(
    { toUserId: userId, status: 'active', expiresAt: { $lte: new Date() } },
    { $set: { status: 'expired' } }
  );
  return await this.find({ toUserId: userId, status: 'active' })
    .populate('permission')
    .populate('fromUserId', 'firstName lastName email');
};

DelegatedPermissionSchema.methods.toJSON = function () {
  const obj = this.toObject();
  obj.id = obj._id;
  delete obj._id;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('DelegatedPermission', DelegatedPermissionSchema);
