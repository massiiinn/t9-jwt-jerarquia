const mongoose = require('mongoose');

const RoleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'El nom del rol és obligatori'],
    unique: true,
    trim: true,
    lowercase: true
  },
  level: {
    type: Number,
    required: [true, 'El nivell del rol és obligatori'],
    min: 1,
    max: 5
  },
  parentRole: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    default: null
  },
  permissions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Permission'
  }],
  description: {
    type: String,
    trim: true,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isSystemRole: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

RoleSchema.index({ name: 1 });
RoleSchema.index({ level: 1 });

/**
 * Obté tots els permisos del rol (propis + heretats dels pares)
 */
RoleSchema.methods.getAllPermissions = async function () {
  await this.populate('permissions');
  let allPerms = [...this.permissions];

  if (this.parentRole) {
    const parent = await mongoose.model('Role').findById(this.parentRole);
    if (parent) {
      const parentPerms = await parent.getAllPermissions();
      allPerms = [...allPerms, ...parentPerms];
    }
  }

  // Eliminar duplicats per nom
  const seen = new Set();
  return allPerms.filter(p => {
    const key = p._id.toString();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/**
 * Obté la jerarquia completa del rol (rol + tots els pares)
 */
RoleSchema.methods.getHierarchy = async function () {
  const chain = [{ id: this._id, name: this.name, level: this.level }];
  if (this.parentRole) {
    const parent = await mongoose.model('Role').findById(this.parentRole);
    if (parent) {
      const parentChain = await parent.getHierarchy();
      chain.push(...parentChain);
    }
  }
  return chain;
};

RoleSchema.methods.toJSON = function () {
  const obj = this.toObject();
  obj.id = obj._id;
  delete obj._id;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('Role', RoleSchema);
