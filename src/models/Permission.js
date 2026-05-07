const mongoose = require('mongoose');

const PermissionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'El nom del permís és obligatori'],
    unique: true,
    trim: true,
    lowercase: true
  },
  description: {
    type: String,
    required: [true, 'La descripció és obligatòria'],
    trim: true
  },
  category: {
    type: String,
    required: [true, 'La categoria és obligatòria'],
    trim: true,
    lowercase: true,
    enum: ['tasks', 'users', 'roles', 'permissions', 'audit', 'delegations', 'system']
  },
  isSystemPermission: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

PermissionSchema.methods.toJSON = function () {
  const obj = this.toObject();
  obj.id = obj._id;
  delete obj._id;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('Permission', PermissionSchema);
