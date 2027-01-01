#!/usr/bin/env node
// ============================================================================
// THAI HISTORY – LIFE THROUGH TIME (v34.4.0)
// VPS Load Test & Self-Test Benchmark Script (game-server/scripts/load_test_vps.mjs)
//
// Usage:
//   CI / local self-test (ephemeral local server, 20 simulated clients):
//     node game-server/scripts/load_test_vps.mjs --self-test
//
//   Live VPS benchmark (supported client tiers: 10, 25, 50, 100, 250, 500):
//     node game-server/scripts/load_test_vps.mjs --url https://api.example.com --clients 50
// ============================================================================

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { URL } from 'node:url';
import WebSocket from 'ws';
import { createGameServer } from '../src/server.js';

const ALLOWED_CLIENT_TIERS = new Set([10, 25, 50, 100, 250, 500]);

function parseArgs(argv) {
  const args = {
    selfTest: false,
    url: '',
    clients: 20,
    origin: 'https://poltep-edu.github.io',
    token: '',
    timeoutMs: 8000,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--self-test') {
      args.selfTest = true;
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--url' && argv[i + 1]) {
      args.url = String(argv[++i]).trim();
    } else if (arg === '--clients' && argv[i + 1]) {
      args.clients = Number.parseInt(argv[++i], 10);
    } else if (arg === '--origin' && argv[i + 1]) {
      args.origin = String(argv[++i]).trim();
    } else if (arg === '--token' && argv[i + 1]) {
      args.token = String(argv[++i]).trim();
    } else if (arg === '--timeout' && argv[i + 1]) {
      args.timeoutMs = Math.max(1000, Number.parseInt(argv[++i], 10) || 8000);
    }
  }
  return args;
}

function percentile(sortedValues, p) {
  if (!sortedValues.length) return 0;
  const idx = Math.min(
    sortedValues.length - 1,
    Math.max(0, Math.ceil((p / 100) * sortedValues.length) - 1)
  );
  return Number(sortedValues[idx].toFixed(2));
}

function summarizeLatencies(values) {
  if (!values.length) {
    return { count: 0, minMs: 0, avgMs: 0, p50Ms: 0, p95Ms: 0, maxMs: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count: sorted.length,
    minMs: Number(sorted[0].toFixed(2)),
    avgMs: Number((sum / sorted.length).toFixed(2)),
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function deriveEndpoints(rawTarget) {
  const parsed = new URL(rawTarget);
  if (!['http:', 'https:', 'ws:', 'wss:'].includes(parsed.protocol)) {
    throw new Error('Target URL must use http, https, ws, or wss protocol');
  }
  const httpProto = parsed.protocol === 'wss:' || parsed.protocol === 'https:' ? 'https:' : 'http:';
  const wsProto = httpProto === 'https:' ? 'wss:' : 'ws:';
  const originBase = `${httpProto}//${parsed.host}`;
  const wsBase = `${wsProto}//${parsed.host}/ws`;
  return {
    healthUrl: `${originBase}/health`,
    wsUrl: wsBase,
  };
}

function makeDevToken(uid, displayName) {
  return `dev:${uid}:${encodeURIComponent(displayName)}`;
}

function waitForWsMessage(ws, predicate, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Timed out waiting for WebSocket message'));
    }, timeoutMs);

    function onMessage(raw) {
      let msg;
      try {
        msg = JSON.parse(raw.toString('utf8'));
      } catch {
        return;
      }
      if (predicate(msg)) {
        cleanup();
        resolve(msg);
      }
    }

    function onError(err) {
      cleanup();
      reject(err);
    }

    function onClose(code) {
      cleanup();
      reject(new Error(`Socket closed (${code}) before expected message`));
    }

    function cleanup() {
      clearTimeout(timer);
      ws.off('message', onMessage);
      ws.off('error', onError);
      ws.off('close', onClose);
    }

    ws.on('message', onMessage);
    ws.on('error', onError);
    ws.on('close', onClose);
  });
}

async function connectClient({ wsUrl, token, origin, timeoutMs = 6000 }) {
  const start = performance.now();
  const ws = new WebSocket(wsUrl, {
    headers: { Origin: origin },
    handshakeTimeout: timeoutMs,
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      try {
        ws.terminate();
      } catch {
        // ignore
      }
      reject(new Error('WebSocket open timeout'));
    }, timeoutMs);
    ws.once('open', () => {
      clearTimeout(timer);
      resolve();
    });
    ws.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });

  let authOk = null;
  if (token) {
    const authPromise = waitForWsMessage(
      ws,
      (m) => m.type === 'auth_ok' || (m.type === 'error' && m.code === 'AUTH_FAILED'),
      timeoutMs
    );
    ws.send(JSON.stringify({ type: 'auth', token }));
    const msg = await authPromise;
    if (msg.type !== 'auth_ok') {
      ws.close();
      throw new Error(`Auth rejected: ${msg.code || 'AUTH_FAILED'}`);
    }
    authOk = msg;
  }

  const connectMs = performance.now() - start;
  return { ws, authOk, connectMs };
}

async function measurePingRtt(ws, timeoutMs = 4000) {
  const t0 = performance.now();
  const pongPromise = waitForWsMessage(ws, (m) => m.type === 'pong', timeoutMs);
  ws.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
  await pongPromise;
  return performance.now() - t0;
}

async function fetchHealth(healthUrl, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(healthUrl, { signal: controller.signal });
    const data = await res.json();
    return { ok: res.ok, status: res.status, latencyMs: performance.now() - t0, data };
  } finally {
    clearTimeout(timer);
  }
}

async function runSelfTest() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thai-history-vps-load-'));
  const dbPath = path.join(tmpDir, 'load_test.sqlite');
  const server = createGameServer({
    host: '127.0.0.1',
    port: 0,
    dbPath,
    devAuthBypass: true,
    allowedOrigins: ['https://poltep-edu.github.io'],
    rateLimitMsgMs: 250,
    maxConnections: 200,
    wsHeartbeatMs: 200,
    wsHeartbeatTimeoutMs: 500,
    worldTickMs: 200,
  });

  const cpuStart = process.cpuUsage();
  const wallStart = performance.now();
  const connectLatencies = [];
  const pingLatencies = [];
  const moveLatencies = [];
  let reconnectSuccesses = 0;
  let totalErrors = 0;

  try {
    const { port } = await server.start();
    const healthUrl = `http://127.0.0.1:${port}/health`;
    const wsUrl = `ws://127.0.0.1:${port}/ws`;
    const origin = 'https://poltep-edu.github.io';

    const clientCount = 20;
    const sessions = [];

    // 1. Connect 20 concurrent simulated clients
    const connected = await Promise.all(
      Array.from({ length: clientCount }, (_, idx) => {
        const uid = `load_bot_${idx + 1}`;
        const token = makeDevToken(uid, `ผู้เล่นทดสอบ_${idx + 1}`);
        return connectClient({ wsUrl, token, origin, timeoutMs: 6000 }).then((c) => {
          connectLatencies.push(c.connectMs);
          return { uid, token, ws: c.ws };
        });
      })
    );
    sessions.push(...connected);

    // 2. Same-UID multi-device presence check (2nd socket for load_bot_1)
    const dualSocket = await connectClient({
      wsUrl,
      token: sessions[0].token,
      origin,
      timeoutMs: 6000,
    });
    connectLatencies.push(dualSocket.connectMs);

    const midHealth = await fetchHealth(healthUrl);
    if (!midHealth.ok || midHealth.data.onlinePlayers !== clientCount) {
      throw new Error(
        `Multi-device presence deduplication failed: expected ${clientCount} onlinePlayers, got ${midHealth.data?.onlinePlayers}`
      );
    }
    if (midHealth.data.totalConnections !== clientCount + 1) {
      throw new Error(
        `Expected ${clientCount + 1} totalConnections with dual device, got ${midHealth.data?.totalConnections}`
      );
    }

    // Close 2nd device for load_bot_1 -> player must still remain online
    dualSocket.ws.close();
    await delay(60);
    const afterSingleDeviceClose = await fetchHealth(healthUrl);
    if (afterSingleDeviceClose.data.onlinePlayers !== clientCount) {
      throw new Error(
        `Closing one of two devices removed player prematurely: onlinePlayers=${afterSingleDeviceClose.data.onlinePlayers}`
      );
    }

    // 3. Measure concurrent ping/pong RTT and server-authoritative movement latency
    await Promise.all(
      sessions.map(async (s, idx) => {
        const rtt = await measurePingRtt(s.ws);
        pingLatencies.push(rtt);

        const moveStart = performance.now();
        const movedPromise = waitForWsMessage(s.ws, (m) => m.type === 'self_moved', 4000);
        s.ws.send(JSON.stringify({ type: 'move', dx: idx % 2 === 0 ? 5 : -5, dy: 3 }));
        await movedPromise;
        moveLatencies.push(performance.now() - moveStart);
      })
    );

    // 4. Create a party on bot 1 & bot 2 to verify party cleanup on abrupt disconnect
    const partyCreatedP = waitForWsMessage(sessions[0].ws, (m) => m.type === 'party_update' && m.reason === 'created', 4000);
    sessions[0].ws.send(JSON.stringify({ type: 'party_create' }));
    const partyCreated = await partyCreatedP;
    const partyJoinedP = waitForWsMessage(sessions[1].ws, (m) => m.type === 'party_update' && m.reason === 'joined', 4000);
    sessions[1].ws.send(JSON.stringify({ type: 'party_join', partyId: partyCreated.party.id }));
    await partyJoinedP;

    // 5. Reconnect churn: abruptly terminate 5 clients, reconnect them, verify ping
    const churnTargets = sessions.slice(0, 5);
    for (const s of churnTargets) {
      try {
        s.ws.terminate();
      } catch {
        // ignore
      }
    }
    await delay(80);

    for (let i = 0; i < churnTargets.length; i += 1) {
      const target = churnTargets[i];
      const reconn = await connectClient({
        wsUrl,
        token: target.token,
        origin,
        timeoutMs: 6000,
      });
      connectLatencies.push(reconn.connectMs);
      const rtt = await measurePingRtt(reconn.ws);
      pingLatencies.push(rtt);
      target.ws = reconn.ws;
      reconnectSuccesses += 1;
    }

    // 6. Disconnect ALL clients (half graceful close, half abrupt terminate) and verify ZERO ghost presence
    for (let i = 0; i < sessions.length; i += 1) {
      try {
        if (i % 2 === 0) {
          sessions[i].ws.close();
        } else {
          sessions[i].ws.terminate();
        }
      } catch {
        totalErrors += 1;
      }
    }

    // Wait briefly for close events and run one sweep to mimic heartbeat cleanup
    let finalHealth = null;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await delay(50);
      server.gameLoop.sweepStaleConnections();
      const h = await fetchHealth(healthUrl);
      finalHealth = h.data;
      if (
        finalHealth.onlinePlayers === 0 &&
        finalHealth.totalConnections === 0 &&
        finalHealth.activeRooms === 0 &&
        finalHealth.activeParties === 0
      ) {
        break;
      }
    }

    if (
      !finalHealth ||
      finalHealth.onlinePlayers !== 0 ||
      finalHealth.totalConnections !== 0 ||
      finalHealth.activeRooms !== 0 ||
      finalHealth.activeParties !== 0
    ) {
      throw new Error(
        `Ghost presence detected after disconnect: onlinePlayers=${finalHealth?.onlinePlayers}, totalConnections=${finalHealth?.totalConnections}, activeRooms=${finalHealth?.activeRooms}, activeParties=${finalHealth?.activeParties}`
      );
    }

    const wallMs = performance.now() - wallStart;
    const cpuDelta = process.cpuUsage(cpuStart);
    const mem = process.memoryUsage();
    const connStats = summarizeLatencies(connectLatencies);
    const pingStats = summarizeLatencies(pingLatencies);
    const moveStats = summarizeLatencies(moveLatencies);

    console.log('VPS LOAD TEST SELF-TEST SUMMARY (PASS)');
    console.log(`Mode: self-test (ephemeral local server)`);
    console.log(`Simulated clients: ${clientCount} (plus 1 multi-device dual socket, ${reconnectSuccesses} reconnects)`);
    console.log(`Duration: ${wallMs.toFixed(1)} ms | Errors: ${totalErrors}`);
    console.log(`Connect latency ms: p50=${connStats.p50Ms} p95=${connStats.p95Ms} max=${connStats.maxMs} avg=${connStats.avgMs}`);
    console.log(`Ping RTT ms: p50=${pingStats.p50Ms} p95=${pingStats.p95Ms} max=${pingStats.maxMs} avg=${pingStats.avgMs}`);
    console.log(`Move RTT ms: p50=${moveStats.p50Ms} p95=${moveStats.p95Ms} max=${moveStats.maxMs} avg=${moveStats.avgMs}`);
    console.log(
      `Process CPU ms: user=${(cpuDelta.user / 1000).toFixed(1)} system=${(cpuDelta.system / 1000).toFixed(1)} | RAM MB: rss=${(mem.rss / 1048576).toFixed(1)} heapUsed=${(mem.heapUsed / 1048576).toFixed(1)}`
    );
    console.log(
      `Post-disconnect health: onlinePlayers=${finalHealth.onlinePlayers} totalConnections=${finalHealth.totalConnections} activeRooms=${finalHealth.activeRooms} activeParties=${finalHealth.activeParties} (ZERO ghost presence)`
    );
  } finally {
    await server.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function runLiveBenchmark(args) {
  if (!ALLOWED_CLIENT_TIERS.has(args.clients)) {
    throw new Error(
      `Invalid --clients value (${args.clients}). Supported tiers: 10, 25, 50, 100, 250, 500`
    );
  }
  const { healthUrl, wsUrl } = deriveEndpoints(args.url);
  const cpuStart = process.cpuUsage();
  const wallStart = performance.now();

  const preHealth = await fetchHealth(healthUrl, args.timeoutMs);
  if (!preHealth.ok) {
    throw new Error(`Health check failed at ${healthUrl} (HTTP ${preHealth.status})`);
  }

  const connectLatencies = [];
  const pingLatencies = [];
  const healthLatencies = [preHealth.latencyMs];
  const openSockets = [];
  let connectFailures = 0;
  let pingFailures = 0;

  // Connect in gentle batches of 25 to avoid local ephemeral port bursts
  const batchSize = 25;
  for (let offset = 0; offset < args.clients; offset += batchSize) {
    const count = Math.min(batchSize, args.clients - offset);
    const batch = Array.from({ length: count }, async () => {
      try {
        const res = await connectClient({
          wsUrl,
          token: args.token || '',
          origin: args.origin,
          timeoutMs: args.timeoutMs,
        });
        connectLatencies.push(res.connectMs);
        openSockets.push(res.ws);
      } catch {
        connectFailures += 1;
      }
    });
    await Promise.all(batch);
  }

  // Run ping/pong RTT checks on connected sockets
  await Promise.all(
    openSockets.map(async (ws) => {
      try {
        const rtt = await measurePingRtt(ws, args.timeoutMs);
        pingLatencies.push(rtt);
      } catch {
        pingFailures += 1;
      }
    })
  );

  // Sample /health under load
  const midHealth = await fetchHealth(healthUrl, args.timeoutMs);
  healthLatencies.push(midHealth.latencyMs);

  // Close all benchmark sockets cleanly
  for (const ws of openSockets) {
    try {
      ws.close();
    } catch {
      // ignore
    }
  }
  await delay(300);

  const postHealth = await fetchHealth(healthUrl, args.timeoutMs);
  healthLatencies.push(postHealth.latencyMs);

  const wallMs = performance.now() - wallStart;
  const cpuDelta = process.cpuUsage(cpuStart);
  const mem = process.memoryUsage();
  const connStats = summarizeLatencies(connectLatencies);
  const pingStats = summarizeLatencies(pingLatencies);
  const healthStats = summarizeLatencies(healthLatencies);

  console.log('VPS LIVE BENCHMARK SUMMARY');
  console.log(`Target: ${args.url}`);
  console.log(`Requested clients: ${args.clients} | Connected: ${openSockets.length} | Failed: ${connectFailures}`);
  console.log(`Ping success: ${pingLatencies.length} | Ping failures: ${pingFailures}`);
  console.log(`Duration: ${wallMs.toFixed(1)} ms`);
  console.log(`HTTP /health latency ms: p50=${healthStats.p50Ms} p95=${healthStats.p95Ms} max=${healthStats.maxMs}`);
  console.log(`WS connect latency ms: p50=${connStats.p50Ms} p95=${connStats.p95Ms} max=${connStats.maxMs} avg=${connStats.avgMs}`);
  console.log(`WS ping RTT ms: p50=${pingStats.p50Ms} p95=${pingStats.p95Ms} max=${pingStats.maxMs} avg=${pingStats.avgMs}`);
  console.log(
    `Runner CPU ms: user=${(cpuDelta.user / 1000).toFixed(1)} system=${(cpuDelta.system / 1000).toFixed(1)} | Runner RAM MB: rss=${(mem.rss / 1048576).toFixed(1)} heapUsed=${(mem.heapUsed / 1048576).toFixed(1)}`
  );
  console.log(
    `Server /health before -> peak -> after: connections ${preHealth.data.totalConnections} -> ${midHealth.data.totalConnections} -> ${postHealth.data.totalConnections} | onlinePlayers ${preHealth.data.onlinePlayers} -> ${midHealth.data.onlinePlayers} -> ${postHealth.data.onlinePlayers}`
  );

  if (connectFailures > 0 || pingFailures > 0) {
    process.exitCode = 1;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (!args.selfTest && !args.url)) {
    console.log('Usage:');
    console.log('  node game-server/scripts/load_test_vps.mjs --self-test');
    console.log('  node game-server/scripts/load_test_vps.mjs --url https://your-vps-domain --clients <10|25|50|100|250|500> [--token <bearer>] [--origin <origin>]');
    process.exit(args.help ? 0 : 1);
  }

  if (args.selfTest) {
    await runSelfTest();
    return;
  }
  await runLiveBenchmark(args);
}

main().catch((err) => {
  console.error(`VPS load test failed: ${err?.message || err}`);
  process.exit(1);
});
