const mongoose = require('mongoose');
const crypto = require('crypto');

const PasswordResetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 60 * 60 * 1000) // 1 hora
  },
  usedAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

PasswordResetSchema.index({ token: 1 });
PasswordResetSchema.index({ userId: 1 });
PasswordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/**
 * Genera un token de reset
 */
PasswordResetSchema.statics.generateToken = function () {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Crea un nou token de reset per un usuari (invalida els anteriors)
 */
PasswordResetSchema.statics.createForUser = async function (userId) {
  // Esborra tokens anteriors
  await this.deleteMany({ userId });
  const token = this.generateToken();
  const reset = await this.create({ userId, token });
  return token;
};

/**
 * Valida un token de reset
 */
PasswordResetSchema.statics.validateToken = async function (token) {
  const reset = await this.findOne({
    token,
    expiresAt: { $gt: new Date() },
    usedAt: null
  });
  return reset;
};

module.exports = mongoose.model('PasswordReset', PasswordResetSchema);
