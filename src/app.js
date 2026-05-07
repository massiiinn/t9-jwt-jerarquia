require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cron = require('node-cron');
const connectDB = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Seguretat HTTP ───────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Connexió BD ──────────────────────────────────────────────
connectDB().then(async () => {
  const seedRoles = require('./seeds/seedRoles');
  await seedRoles();
});

// ─── Importar rutes ───────────────────────────────────────────
const authRoutes       = require('./routes/authRoutes');
const userRoutes       = require('./routes/userRoutes');
const roleRoutes       = require('./routes/roleRoutes');
const permissionRoutes = require('./routes/permissionRoutes');
const delegationRoutes = require('./routes/delegationRoutes');
const taskRoutes       = require('./routes/taskRoutes');
const auditRoutes      = require('./routes/auditRoutes');

// ─── Middleware d'auditoria (global) ─────────────────────────
const auditMiddleware = require('./middleware/auditMiddleware');
app.use(auditMiddleware);

// ─── Rutes ────────────────────────────────────────────────────
app.use('/api/auth',        authRoutes);
app.use('/api/users',       userRoutes);
app.use('/api/roles',       roleRoutes);
app.use('/api/permissions', permissionRoutes);
app.use('/api/delegations', delegationRoutes);
app.use('/api/tasks',       taskRoutes);
app.use('/api/audit',       auditRoutes);

// ─── Ruta health check ────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'API T9 funcionant correctament', timestamp: new Date().toISOString() });
});

// ─── 404 handler ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Ruta no trobada: ${req.originalUrl}` });
});

// ─── Error handler global ────────────────────────────────────
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// ─── Cron job: netejar delegacions expirades cada hora ───────
cron.schedule('0 * * * *', async () => {
  try {
    const DelegatedPermission = require('./models/DelegatedPermission');
    const count = await DelegatedPermission.expireOld();
    if (count > 0) console.log(`🕐 Cron: ${count} delegacions expirades actualitzades`);
  } catch (err) {
    console.error('Cron error:', err.message);
  }
});

// ─── Iniciar servidor ─────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Servidor T9 iniciat al port ${PORT}`);
  console.log(`📌 Endpoints disponibles:`);
  console.log(`   Auth:        /api/auth/*`);
  console.log(`   Users:       /api/users/*`);
  console.log(`   Roles:       /api/roles/*`);
  console.log(`   Permissions: /api/permissions/*`);
  console.log(`   Delegations: /api/delegations/*`);
  console.log(`   Tasks:       /api/tasks/*`);
  console.log(`   Audit:       /api/audit/*`);
  console.log(`   Health:      /health`);
});

module.exports = app;
