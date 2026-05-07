const { validationResult } = require('express-validator');
const User = require('../models/User');
const Role = require('../models/Role');
const TokenBlacklist = require('../models/TokenBlacklist');
const PasswordReset = require('../models/PasswordReset');
const jwtService = require('../services/jwtService');
const auditService = require('../services/auditService');
const emailService = require('../services/emailService');
const { getEffectivePermissions } = require('../services/permissionService');

/**
 * POST /api/auth/register
 */
exports.register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { email, password, firstName, lastName } = req.body;

  try {
    // Comprova email duplicat
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, error: 'Aquest email ja està registrat' });
    }

    // Assigna rol per defecte (user, level 2)
    const defaultRole = await Role.findOne({ name: 'user' });
    if (!defaultRole) {
      return res.status(500).json({ success: false, error: 'Rol per defecte no trobat. Executa els seeds.' });
    }

    const user = await User.create({ email, password, firstName: firstName || '', lastName: lastName || '', role: defaultRole._id });

    // Genera tokens
    const accessToken = jwtService.generateAccessToken(user._id, defaultRole._id, defaultRole.name);
    const refreshToken = jwtService.generateRefreshToken(user._id);

    // Obté permisos
    await user.populate({ path: 'role', populate: { path: 'permissions' } });
    const permissions = await getEffectivePermissions(user);

    await auditService.logAction(user._id, 'auth:register', user._id.toString(), 'user', { email }, 'success', req);

    res.status(201).json({
      success: true,
      message: 'Usuari registrat correctament',
      data: {
        accessToken,
        refreshToken,
        expiresIn: jwtService.accessExpiresIn,
        user: user.toJSON(),
        permissions
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * POST /api/auth/login
 */
exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email })
      .select('+password')
      .populate({ path: 'role', populate: { path: 'permissions' } });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, error: 'Credencials incorrectes' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, error: 'Compte desactivat' });
    }

    // Actualitza lastLogin
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const roleName = user.role ? user.role.name : 'user';
    const accessToken = jwtService.generateAccessToken(user._id, user.role?._id, roleName);
    const refreshToken = jwtService.generateRefreshToken(user._id);

    const permissions = await getEffectivePermissions(user);

    await auditService.logAction(user._id, 'auth:login', user._id.toString(), 'auth', {}, 'success', req);

    res.status(200).json({
      success: true,
      message: 'Sessió iniciada correctament',
      data: {
        accessToken,
        refreshToken,
        expiresIn: jwtService.accessExpiresIn,
        user: user.toJSON(),
        permissions
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * POST /api/auth/refresh
 */
exports.refresh = async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ success: false, error: 'refreshToken és obligatori' });
  }

  try {
    // Verifica el refresh token
    let decoded;
    try {
      decoded = jwtService.verifyRefreshToken(refreshToken);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, error: 'Refresh token expirat', code: 'TOKEN_EXPIRED' });
      }
      return res.status(401).json({ success: false, error: 'Refresh token invàlid', code: 'INVALID_TOKEN' });
    }

    // Comprova blacklist
    const isBlacklisted = await TokenBlacklist.isBlacklisted(refreshToken);
    if (isBlacklisted) {
      return res.status(401).json({ success: false, error: 'Token revocat', code: 'TOKEN_REVOKED' });
    }

    const user = await User.findById(decoded.userId).populate({ path: 'role', populate: { path: 'permissions' } });
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, error: 'Usuari no trobat' });
    }

    const roleName = user.role ? user.role.name : 'user';
    const newAccessToken = jwtService.generateAccessToken(user._id, user.role?._id, roleName);

    res.status(200).json({
      success: true,
      data: {
        accessToken: newAccessToken,
        expiresIn: jwtService.accessExpiresIn
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * POST /api/auth/logout
 */
exports.logout = async (req, res) => {
  const { refreshToken } = req.body;

  try {
    const accessToken = req.token;

    // Afegeix access token a blacklist
    const accessExpiry = jwtService.getTokenExpiry(accessToken);
    await TokenBlacklist.addToken(accessToken, req.user._id, accessExpiry);

    // Afegeix refresh token a blacklist si s'ha enviat
    if (refreshToken) {
      const refreshExpiry = jwtService.getTokenExpiry(refreshToken);
      await TokenBlacklist.addToken(refreshToken, req.user._id, refreshExpiry);
    }

    await auditService.logAction(req.user._id, 'auth:logout', req.user._id.toString(), 'auth', {}, 'success', req);

    res.status(200).json({ success: true, message: 'Sessió tancada correctament' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * POST /api/auth/forgot-password
 */
exports.forgotPassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { email } = req.body;

  try {
    const user = await User.findOne({ email });

    // Sempre retornem 200 per seguretat (no revelar si l'email existeix)
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'Si l\'email existeix, rebràs un correu amb instruccions'
      });
    }

    const token = await PasswordReset.createForUser(user._id);
    const result = await emailService.sendPasswordResetEmail(email, token);

    res.status(200).json({
      success: true,
      message: 'Si l\'email existeix, rebràs un correu amb instruccions',
      // En dev mostrem el token directament
      ...(process.env.NODE_ENV === 'development' && { resetToken: token })
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * POST /api/auth/reset-password/:token
 */
exports.resetPassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { token } = req.params;
  const { newPassword } = req.body;

  try {
    const resetEntry = await PasswordReset.validateToken(token);
    if (!resetEntry) {
      return res.status(400).json({ success: false, error: 'Token invàlid o expirat' });
    }

    const user = await User.findById(resetEntry.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Usuari no trobat' });
    }

    user.password = newPassword;
    await user.save();

    // Marca el token com a usat
    resetEntry.usedAt = new Date();
    await resetEntry.save();

    res.status(200).json({ success: true, message: 'Contrasenya actualitzada correctament' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

/**
 * GET /api/auth/me
 */
exports.getMe = async (req, res) => {
  try {
    await req.user.populate({ path: 'role', populate: { path: 'permissions' } });
    const permissions = await getEffectivePermissions(req.user);

    res.status(200).json({
      success: true,
      data: { user: req.user.toJSON(), permissions }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};
