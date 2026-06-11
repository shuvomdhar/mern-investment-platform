const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { initROICron } = require('./jobs/roiCron');
const { processAllROI } = require('./services/roiService');

// Load env vars
dotenv.config();

const app = express();

// Middleware
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'], credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/investments', require('./routes/investmentRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/referrals', require('./routes/referralRoutes'));
app.use('/api/roi', require('./routes/roiRoutes'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * POST /api/admin/trigger-roi
 * Manual trigger for ROI processing (development/testing only).
 * In production this should be protected by admin auth.
 */
app.post('/api/admin/trigger-roi', async (req, res) => {
  try {
    const result = await processAllROI(new Date());
    res.json({ success: true, message: 'ROI processing completed.', result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Error Handling
app.use(notFound);
app.use(errorHandler);

// Start Server
const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}\n`);
  });

  // Initialize cron job
  initROICron();
};

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

module.exports = app;
