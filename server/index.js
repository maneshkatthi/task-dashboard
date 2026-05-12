/**
 * index.js — Task Command · Socket.io Server
 * ─────────────────────────────────────────────────────────
 * Entry point. Wires together:
 *   Express  → REST API
 *   Socket.io → real-time events
 *   fileStore → JSON persistence (swap for MongoDB later)
 */

require('dotenv').config();

const express      = require('express');
const http         = require('http');
const { Server }   = require('socket.io');
const cors         = require('cors');
const os           = require('os');

const taskRoutes          = require('./routes/tasks');
const registerSocketHandlers = require('./socket/socketHandler');
const errorHandler        = require('./middleware/errorHandler');

// ── Create app & HTTP server ──────────────────────────────────────────────────
const app    = express();
const server = http.createServer(app);

// ── Socket.io ─────────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

// Make `io` available to REST controllers via req.app.get('io')
app.set('io', io);

// Register all socket event handlers
registerSocketHandlers(io);

// ── Express middleware ────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());                // parse JSON bodies
app.use(express.urlencoded({ extended: false })); // parse form bodies

// Request logger (dev only)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, _res, next) => {
    console.log(`  [${new Date().toLocaleTimeString()}] ${req.method} ${req.path}`);
    next();
  });
}

// ── REST Routes ───────────────────────────────────────────────────────────────
app.use('/api/tasks', taskRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status:  'ok',
    uptime:  process.uptime().toFixed(1) + 's',
    clients: io.engine.clientsCount,
    env:     process.env.NODE_ENV,
  });
});

// Catch-all for undefined routes
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Route not found.' });
});

// Global error handler (must be LAST)
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT, 10) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
  // Find the LAN IP to display
  const nets  = os.networkInterfaces();
  let   lanIp = 'localhost';
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) { lanIp = net.address; break; }
    }
  }

  const line = '─'.repeat(48);
  console.log(`\n  ╭${line}╮`);
  console.log(`  │   🚀  Task Command  ·  Socket.io Server         │`);
  console.log(`  │${line}│`);
  console.log(`  │   Local    → http://localhost:${PORT}                │`);
  console.log(`  │   Network  → http://${lanIp}:${PORT}            │`);
  console.log(`  │${line}│`);
  console.log(`  │   REST API → http://${lanIp}:${PORT}/api/tasks  │`);
  console.log(`  │   Health   → http://${lanIp}:${PORT}/health     │`);
  console.log(`  ╰${line}╯\n`);
});
