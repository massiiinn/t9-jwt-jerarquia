const mongoose = require('mongoose');

const TokenBlacklistSchema = new mongoose.Schema({
  token: {
    type: String,
    required: true,
    unique: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  revokedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 } // TTL: s'esborra automàticament quan expira
  }
});

TokenBlacklistSchema.index({ token: 1 });
TokenBlacklistSchema.index({ userId: 1 });

/**
 * Comprova si un token està en la blacklist
 */
TokenBlacklistSchema.statics.isBlacklisted = async function (token) {
  const entry = await this.findOne({ token });
  return !!entry;
};

/**
 * Afegeix un token a la blacklist
 */
TokenBlacklistSchema.statics.addToken = async function (token, userId, expiresAt) {
  try {
    await this.create({ token, userId, expiresAt });
  } catch (err) {
    // Si ja existeix (duplicate key), no és un error
    if (err.code !== 11000) throw err;
  }
};

module.exports = mongoose.model('TokenBlacklist', TokenBlacklistSchema);
