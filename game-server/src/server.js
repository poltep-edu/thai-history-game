import http from 'node:http';
import { pathToFileURL, URL } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { loadConfig } from './config.js';
import { createAuthVerifier } from './auth.js';
import { createDatabase } from './db.js';
import { createGameLoop } from './game_loop.js';

export function createGameServer(overrides = {}) {
  const baseConfig = loadConfig();
  const config = Object.freeze({ ...baseConfig, ...overrides });

  const db = createDatabase(config.dbPath);
  const auth = createAuthVerifier(config);
  const gameLoop = createGameLoop({ db, config, auth });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOriginSet = new Set(config.allowedOrigins);
  function isOriginAllowed(origin) {
    if (!origin) return true; // Allow non-browser health checks and server tools.
    return allowedOriginSet.has(origin);
  }

  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin not allowed by CORS'));
        }
      },
      credentials: false,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '64kb' }));

  const startedAt = Date.now();

  // Privacy-safe health endpoint: aggregate metrics only, strictly zero PII.
  app.get('/health', (_req, res) => {
    const loopMetrics = gameLoop.getHealthMetrics();
    const dbStats = db.getStats();
    res.status(200).json({
      status: 'ok',
      service: 'thai-history-game-server',
      uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
      onlinePlayers: loopMetrics.onlinePlayers,
      totalConnections: loopMetrics.totalConnections,
      activeRooms: loopMetrics.activeRooms,
      activeParties: loopMetrics.activeParties,
      totalRegisteredPlayers: dbStats.totalRegisteredPlayers,
      openMarketListings: dbStats.openMarketListings,
    });
  });

  app.post('/api/session', async (req, res) => {
    const token = auth.extractBearerToken(req);
    if (!token) {
      res.status(401).json({ ok: false, error: 'Missing Bearer token' });
      return;
    }

    try {
      const verified = await auth.verifyIdToken(token);
      const player = db.getOrCreatePlayer(verified.uid, verified.displayName);
      const inventory = db.getInventory(player.uid);
      res.status(200).json({
        ok: true,
        player,
        inventory,
        wsPath: '/ws',
      });
    } catch {
      res.status(401).json({ ok: false, error: 'Invalid or expired authentication token' });
    }
  });

  app.use((err, _req, res, _next) => {
    if (err && err.message === 'Origin not allowed by CORS') {
      res.status(403).json({ ok: false, error: 'Forbidden origin' });
      return;
    }
    res.status(500).json({ ok: false, error: 'Internal server error' });
  });

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 16 * 1024,
  });

  httpServer.on('upgrade', (req, socket, head) => {
    let pathname = '';
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname;
    } catch {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      socket.destroy();
      return;
    }

    if (pathname !== '/ws') {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    const origin = req.headers.origin;
    if (origin && !isOriginAllowed(origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    if (gameLoop.getTotalConnections() >= config.maxConnections) {
      socket.write('HTTP/1.1 503 Service Unavailable\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      gameLoop.handleConnection(ws, req);
    });
  });

  let closed = false;

  async function start() {
    await new Promise((resolve, reject) => {
      httpServer.once('error', reject);
      httpServer.listen(config.port, config.host, () => {
        httpServer.off('error', reject);
        resolve();
      });
    });
    const addr = httpServer.address();
    return {
      host: typeof addr === 'object' && addr ? addr.address : config.host,
      port: typeof addr === 'object' && addr ? addr.port : config.port,
    };
  }

  async function stop() {
    if (closed) return;
    closed = true;

    gameLoop.shutdown();

    await new Promise((resolve) => {
      wss.close(() => resolve());
    });

    await new Promise((resolve) => {
      httpServer.close(() => resolve());
    });

    db.close();
  }

  return {
    config,
    db,
    gameLoop,
    httpServer,
    start,
    stop,
  };
}

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  const server = createGameServer();

  server
    .start()
    .then(({ host, port }) => {
      console.log(`thai-history-game-server listening on ${host}:${port}`);
    })
    .catch((err) => {
      console.error('Failed to start game server:', err.message);
      process.exitCode = 1;
    });

  let shuttingDown = false;
  const handleSignal = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}, shutting down gracefully...`);
    try {
      await server.stop();
      process.exit(0);
    } catch {
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void handleSignal('SIGTERM'));
  process.on('SIGINT', () => void handleSignal('SIGINT'));
}

export default createGameServer;
