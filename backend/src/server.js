const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();

function normalizeOrigin(url) {
  if (!url || typeof url !== 'string') return null;
  return url.trim().replace(/\/$/, '');
}

function corsOriginOption() {
  const list = [];
  const fe = normalizeOrigin(process.env.FRONTEND_URL);
  if (fe) list.push(fe);
  const extra = process.env.CORS_ORIGINS;
  if (extra) {
    for (const part of extra.split(',')) {
      const o = normalizeOrigin(part);
      if (o) list.push(o);
    }
  }
  const uniq = [...new Set(list)];
  if (uniq.length === 0) return true;
  return uniq;
}

const trustProxy = process.env.TRUST_PROXY_HOPS;
app.set('trust proxy', trustProxy === undefined ? 1 : Number(trustProxy));

// Middleware
app.use(cors({ origin: corsOriginOption(), credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

const sequelize = require('./config/database');

// Database Connection
sequelize.sync()
  .then(() => console.log('🍃 Connected to Oasis MySQL & Synced'))
  .catch(err => console.error('❌ MySQL Connection Error:', err));

// Routes
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const scanRoutes = require('./routes/scanRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/scan', scanRoutes);

// Basic Route
app.get('/', (req, res) => {
  res.send('Oasis QR Code API is running...');
});

// Error Handling for process
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('exit', (code) => {
  console.log(`Process is exiting with code: ${code}`);
});

// Start Server
const PORT = process.env.PORT || 8000;
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`✨ Server shining on port ${PORT} (accessible on network)`);
  console.log(
    `[API] Tableau de bord admin : GET http://localhost:${PORT}/api/analytics/dashboard`,
  );
});

server.on('error', (err) => {
  console.error('SERVER ERROR:', err);
});
