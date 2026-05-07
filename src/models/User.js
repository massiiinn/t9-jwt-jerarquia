const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, "L'email és obligatori"],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'La contrasenya és obligatòria'],
    minlength: [6, 'La contrasenya ha de tenir mínim 6 caràcters'],
    select: false
  },
  firstName: {
    type: String,
    trim: true,
    default: ''
  },
  lastName: {
    type: String,
    trim: true,
    default: ''
  },
  // Rol principal de l'usuari (referència a Role)
  role: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    default: null
  },
  // Permisos delegats addicionals
  delegatedPermissions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Permission'
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: null
  }
}, { timestamps: true });

// Hash contrasenya abans de guardar
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Comparar contrasenya
UserSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Obtenir tots els permisos efectius (rol + heretats + delegats)
UserSchema.methods.getEffectivePermissions = async function () {
  let permNames = [];

  if (this.role) {
    const roleDoc = await mongoose.model('Role').findById(this.role);
    if (roleDoc) {
      const allPerms = await roleDoc.getAllPermissions();
      permNames = allPerms.map(p => p.name);
    }
  }

  // Afegir permisos delegats actius
  if (this.delegatedPermissions && this.delegatedPermissions.length > 0) {
    await this.populate('delegatedPermissions');
    const delegatedNames = this.delegatedPermissions.map(p => p.name);
    permNames = [...new Set([...permNames, ...delegatedNames])];
  }

  return permNames;
};

// Verificar si té un permís
UserSchema.methods.hasPermission = async function (permissionName) {
  const perms = await this.getEffectivePermissions();
  return perms.includes(permissionName);
};

// Eliminar password del JSON
UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('User', UserSchema);
