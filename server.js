/**
 * server.js
 * ---------------------------------------------------------------------------
 * Campus Cybersecurity Scanner API
 *
 * A production-ready Express + MongoDB backend exposing three endpoints:
 *   POST /api/scan   - submit a target and receive a (mock) risk assessment
 *   GET  /api/scans  - retrieve paginated historical scan logs
 *   GET  /api/stats  - retrieve aggregate campus security statistics
 *
 * NOTE ON MOCK DATA:
 * The risk-scoring logic and the "campus" metrics below are placeholders
 * generated for demo/UI purposes. They are clearly marked. Swap
 * `generateMockRiskAssessment()` and the `campusStats` block out for calls
 * into your real scanning engine / monitoring system when ready.
 * ---------------------------------------------------------------------------
 */

'use strict';

require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

// -----------------------------------------------------------------------------
// Configuration
// -----------------------------------------------------------------------------
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus_cybersec';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const RISK_LEVELS = ['Safe', 'Suspicious', 'High Risk'];
const SCAN_TYPES = ['quick', 'full', 'port', 'malware'];

// -----------------------------------------------------------------------------
// App + global middleware
// -----------------------------------------------------------------------------
const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: CORS_ORIGIN }));
app.use(compression());
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));

// Basic API rate limiting to protect against abuse.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests. Please try again later.' },
});
app.use('/api/', apiLimiter);

// -----------------------------------------------------------------------------
// Mongoose schema / model
// -----------------------------------------------------------------------------
const scanLogSchema = new mongoose.Schema(
  {
    target: { type: String, required: true, trim: true, maxlength: 255 },
    scanType: { type: String, required: true, enum: SCAN_TYPES, default: 'quick' },
    riskLevel: { type: String, required: true, enum: RISK_LEVELS },
    riskScore: { type: Number, required: true, min: 0, max: 100 },
    findings: { type: [String], default: [] },
    sourceIp: { type: String },
  },
  { timestamps: true }
);

scanLogSchema.index({ createdAt: -1 });
scanLogSchema.index({ riskLevel: 1 });

const ScanLog = mongoose.model('ScanLog', scanLogSchema);

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/** Wraps async route handlers so rejected promises reach the error middleware. */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

/**
 * MOCK risk engine. Replace with a call into your real scanning logic
 * (vulnerability DB lookups, threat-intel feeds, port scans, etc.).
 */
function generateMockRiskAssessment(target, scanType) {
  const riskScore = Math.floor(Math.random() * 100);

  const findingsPool = {
    Safe: [
      'No known vulnerabilities detected',
      'TLS certificate valid and not expiring soon',
      'No matches on active threat-intelligence feeds',
      'Open ports limited to expected services',
    ],
    Suspicious: [
      'Outdated software version detected',
      'Unusual outbound traffic pattern observed',
      'Self-signed or expiring TLS certificate',
      'Non-standard port exposed to the internet',
    ],
    'High Risk': [
      'Signature match against known malware family',
      'Credentials exposed in a public breach database',
      'Open port running an unauthenticated service',
      'Target listed on an active threat-intelligence blocklist',
    ],
  };

  let riskLevel;
  if (riskScore < 40) riskLevel = 'Safe';
  else if (riskScore < 75) riskLevel = 'Suspicious';
  else riskLevel = 'High Risk';

  const pool = findingsPool[riskLevel];
  const count = Math.floor(Math.random() * pool.length) + 1;
  const findings = [...pool].sort(() => 0.5 - Math.random()).slice(0, count);

  return { riskLevel, riskScore, findings, scanType };
}

/** Seeds a handful of historical records on first boot so /api/scans and
 *  /api/stats have something to show in a fresh database. Safe to remove
 *  once real scans are flowing in. */
async function seedMockHistoryIfEmpty() {
  const existing = await ScanLog.countDocuments();
  if (existing > 0) return;

  const sampleTargets = [
    '10.12.4.18', 'lib-printserver.campus.edu', '10.12.9.201',
    'dorm-wifi-ap-07.campus.edu', '192.168.50.44', 'registrar.campus.edu',
    '10.12.2.5', 'iot-cam-east-3.campus.edu', '192.168.50.91',
    'studentportal.campus.edu', '10.12.7.13', 'dining-pos-02.campus.edu',
  ];

  const docs = sampleTargets.map((target, i) => {
    const assessment = generateMockRiskAssessment(target, SCAN_TYPES[i % SCAN_TYPES.length]);
    const createdAt = new Date(Date.now() - i * 6 * 60 * 60 * 1000); // staggered over past days
    return {
      target,
      scanType: assessment.scanType,
      riskLevel: assessment.riskLevel,
      riskScore: assessment.riskScore,
      findings: assessment.findings,
      sourceIp: '127.0.0.1',
      createdAt,
      updatedAt: createdAt,
    };
  });

  await ScanLog.insertMany(docs);
  console.log(`Seeded ${docs.length} mock historical scan records.`);
}

// -----------------------------------------------------------------------------
// Routes
// -----------------------------------------------------------------------------

app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    dbState: mongoose.connection.readyState, // 1 = connected
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

/**
 * POST /api/scan
 * Body: { target: string, scanType?: 'quick'|'full'|'port'|'malware' }
 * Runs a (mock) risk assessment against the given target and persists it.
 */
app.post(
  '/api/scan',
  asyncHandler(async (req, res) => {
    const { target, scanType = 'quick' } = req.body || {};

    if (!target || typeof target !== 'string' || !target.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Field "target" is required and must be a non-empty string.',
      });
    }
    if (target.length > 255) {
      return res.status(400).json({ success: false, error: 'Field "target" is too long.' });
    }
    if (!SCAN_TYPES.includes(scanType)) {
      return res.status(400).json({
        success: false,
        error: `Field "scanType" must be one of: ${SCAN_TYPES.join(', ')}`,
      });
    }

    const assessment = generateMockRiskAssessment(target.trim(), scanType);

    const scanLog = await ScanLog.create({
      target: target.trim(),
      scanType,
      riskLevel: assessment.riskLevel,
      riskScore: assessment.riskScore,
      findings: assessment.findings,
      sourceIp: req.ip,
    });

    res.status(201).json({
      success: true,
      data: {
        id: scanLog._id,
        target: scanLog.target,
        scanType: scanLog.scanType,
        riskLevel: scanLog.riskLevel,
        riskScore: scanLog.riskScore,
        findings: scanLog.findings,
        timestamp: scanLog.createdAt,
      },
    });
  })
);

/**
 * GET /api/scans
 * Query: page=1, limit=20, riskLevel?='Safe'|'Suspicious'|'High Risk', target?=substring
 * Returns paginated historical scan logs, most recent first.
 */
app.get(
  '/api/scans',
  asyncHandler(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const { riskLevel, target } = req.query;

    const filter = {};
    if (riskLevel) {
      if (!RISK_LEVELS.includes(riskLevel)) {
        return res.status(400).json({
          success: false,
          error: `Query "riskLevel" must be one of: ${RISK_LEVELS.join(', ')}`,
        });
      }
      filter.riskLevel = riskLevel;
    }
    if (target) {
      filter.target = { $regex: String(target).slice(0, 255), $options: 'i' };
    }

    const [scans, total] = await Promise.all([
      ScanLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ScanLog.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: scans,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  })
);

/**
 * GET /api/stats
 * Returns scan-derived metrics from MongoDB plus mock campus-wide
 * network health figures (clearly marked) for dashboard use.
 */
app.get(
  '/api/stats',
  asyncHandler(async (req, res) => {
    const [totalScans, riskAgg, last24h, recent] = await Promise.all([
      ScanLog.countDocuments(),
      ScanLog.aggregate([{ $group: { _id: '$riskLevel', count: { $sum: 1 } } }]),
      ScanLog.countDocuments({ createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
      ScanLog.find().sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    const riskBreakdown = { Safe: 0, Suspicious: 0, 'High Risk': 0 };
    riskAgg.forEach((bucket) => {
      if (bucket._id in riskBreakdown) riskBreakdown[bucket._id] = bucket.count;
    });

    // --- MOCK campus-wide metrics (placeholder until wired to real monitoring) ---
    const campusStats = {
      monitoredDevices: 3421,
      activeNetworkSegments: 18,
      openAlerts: riskBreakdown['High Risk'],
      networkUptimePercent: 99.94,
      avgScanResponseMs: 182,
    };
    // --------------------------------------------------------------------------

    res.json({
      success: true,
      data: {
        totalScans,
        scansLast24h: last24h,
        riskBreakdown,
        campusStats,
        recentScans: recent,
        generatedAt: new Date().toISOString(),
      },
    });
  })
);

// -----------------------------------------------------------------------------
// 404 + error handling (must be registered last)
// -----------------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found.' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err.stack || err);
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: NODE_ENV === 'production' ? 'Internal server error.' : err.message,
  });
});

// -----------------------------------------------------------------------------
// Bootstrap: connect to MongoDB, then start the HTTP server
// -----------------------------------------------------------------------------
let server;

async function start() {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected.');

    await seedMockHistoryIfEmpty();

    server = app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT} [${NODE_ENV}]`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

function gracefulShutdown(signal) {
  console.log(`${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await mongoose.connection.close();
      console.log('HTTP server and MongoDB connection closed.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
  // Force-exit if shutdown hangs.
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

start();

module.exports = app; // exported for testing (e.g., supertest)