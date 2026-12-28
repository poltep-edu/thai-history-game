#!/usr/bin/env node
/* THAI HISTORY – LIFE THROUGH TIME (v30.0.0)
 * Firebase Realtime Database Emulator Load Test Script
 *
 * SAFETY LOCK:
 * - Strictly restricted to local Firebase Emulator (127.0.0.1 / localhost) and demo-* project IDs ONLY.
 * - Immediately ABORTS if any Production Firebase URL (*.firebasedatabase.app, *.firebaseio.com,
 *   https://, non-localhost host, or production project thai-history-game-b7bda) is detected.
 *
 * Usage:
 *   firebase emulators:exec --only database --project demo-thai-history-game "node scripts/load_test_emulator.mjs"
 *   node scripts/load_test_emulator.mjs --tiers=10,25,50,75,100
 *   node scripts/load_test_emulator.mjs --self-test
 */
import crypto from "node:crypto";
import { performance } from "node:perf_hooks";

const DEFAULT_TIERS = [10, 25, 50, 75, 100];
const DEFAULT_HOST = "127.0.0.1:9000";
const DEFAULT_PROJECT = "demo-thai-history-game";
const FORBIDDEN_PROD_PATTERNS = [
  /firebasedatabase\.app/i,
  /firebaseio\.com/i,
  /thai-history-game-b7bda/i,
  /^https:\/\//i
];

export function assertEmulatorTargetSafe(rawHost, rawProjectId) {
  const host = String(rawHost || "").trim();
  const projectId = String(rawProjectId || "").trim();

  if (!host) {
    throw new Error("PRODUCTION_GUARD: Missing emulator host. Refusing to run.");
  }
  for (const re of FORBIDDEN_PROD_PATTERNS) {
    if (re.test(host) || re.test(projectId)) {
      throw new Error(
        `PRODUCTION_GUARD: Refusing to target non-emulator/production endpoint (host="${host}", project="${projectId}").`
      );
    }
  }

  const normalizedHost = host.replace(/^http:\/\//i, "");
  const hostOnly = normalizedHost.split("/")[0];
  const isLocalHost =
    /^127\.0\.0\.1(?::\d+)?$/.test(hostOnly) ||
    /^localhost(?::\d+)?$/i.test(hostOnly) ||
    /^\[::1\](?::\d+)?$/.test(hostOnly);

  if (!isLocalHost) {
    throw new Error(
      `PRODUCTION_GUARD: Host "${host}" is not localhost/127.0.0.1. Load test is strictly locked to local Emulator.`
    );
  }

  if (!/^demo-[a-z0-9-]+$/i.test(projectId)) {
    throw new Error(
      `PRODUCTION_GUARD: Project ID "${projectId}" must start with "demo-". Refusing to run against non-demo project.`
    );
  }

  return {
    baseUrl: `http://${hostOnly}`,
    projectId
  };
}

function summarizeLatencies(samples) {
  if (!samples.length) {
    return { count: 0, avgMs: 0, p95Ms: 0, maxMs: 0 };
  }
  const sorted = samples.slice().sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  return {
    count: sorted.length,
    avgMs: Math.round(sum / sorted.length),
    p95Ms: Math.round(sorted[p95Idx]),
    maxMs: Math.round(sorted[sorted.length - 1])
  };
}

function parseCliArgs(argv) {
  const opts = {
    tiers: DEFAULT_TIERS.slice(),
    host: process.env.FIREBASE_DATABASE_EMULATOR_HOST || DEFAULT_HOST,
    project: process.env.FIREBASE_EMULATOR_PROJECT || DEFAULT_PROJECT,
    selfTest: false
  };
  for (const arg of argv) {
    if (arg === "--self-test") {
      opts.selfTest = true;
    } else if (arg.startsWith("--tiers=")) {
      const parsed = arg
        .slice("--tiers=".length)
        .split(",")
        .map((n) => Number(n.trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 250);
      if (parsed.length) opts.tiers = parsed;
    } else if (arg.startsWith("--host=")) {
      opts.host = arg.slice("--host=".length).trim();
    } else if (arg.startsWith("--project=")) {
      opts.project = arg.slice("--project=".length).trim();
    }
  }
  return opts;
}

async function emuRequest(target, method, dbPath, body, counters) {
  // Always assert target safety before issuing any network request
  assertEmulatorTargetSafe(target.baseUrl, target.projectId);
  const cleanPath = String(dbPath || "").replace(/^\/+/, "");
  const url = `${target.baseUrl}/${cleanPath}.json?ns=${encodeURIComponent(target.projectId)}&auth=owner`;
  const t0 = performance.now();
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const dt = performance.now() - t0;
  if (method === "GET") counters.reads += 1;
  else counters.writes += 1;
  if (!res.ok) {
    counters.failed += 1;
    throw new Error(`HTTP ${res.status} on ${method} /${cleanPath}`);
  }
  const data = await res.json().catch(() => null);
  return { ms: dt, data };
}

async function runTier(target, clientCount) {
  const runId = `lt_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
  const counters = { reads: 0, writes: 0, failed: 0 };
  const loginMs = [];
  const presenceMs = [];
  const chatMs = [];
  const saveMs = [];

  const clients = Array.from({ length: clientCount }, (_, idx) => {
    const uid = `u_${runId}_${idx + 1}`;
    const connId = `conn_${crypto.randomBytes(4).toString("hex")}`;
    return { uid, connId, alias: `Tester${idx + 1}` };
  });

  // 1. Login / account check + write
  await Promise.all(
    clients.map(async (c) => {
      try {
        const acctPath = `player_accounts/acct_${c.uid}`;
        const r1 = await emuRequest(
          target,
          "PUT",
          acctPath,
          {
            accountName: c.alias,
            pinHash: crypto.createHash("sha256").update(c.uid).digest("hex").slice(0, 32),
            hashVer: 2,
            ownerUid: c.uid,
            updatedAt: Date.now()
          },
          counters
        );
        const r2 = await emuRequest(target, "GET", acctPath, undefined, counters);
        loginMs.push(r1.ms + r2.ms);
      } catch (_) {}
    })
  );

  // 2. Presence multi-connection write + visibility read
  await Promise.all(
    clients.map(async (c, idx) => {
      try {
        const presPath = `presence/${c.uid}/${c.connId}`;
        const w = await emuRequest(
          target,
          "PUT",
          presPath,
          {
            alias: c.alias,
            eraId: idx % 2 === 0 ? "sukhothai" : "ayutthaya_early",
            eraName: idx % 2 === 0 ? "ยุคสุโขทัย" : "ยุคอยุธยาตอนต้น",
            cityId: idx % 2 === 0 ? "skt_capital" : "aye_capital",
            cityName: idx % 2 === 0 ? "เมืองสุโขทัย" : "เกาะเมืองกรุงศรีอยุธยา",
            roomId: "square",
            roomName: "ลานกลางเมือง",
            x: 50 + (idx % 20),
            y: 50 + (idx % 20),
            level: 1,
            party: "",
            activity: "load_test",
            locationHidden: false,
            connectionId: c.connId,
            ts: Date.now()
          },
          counters
        );
        const r = await emuRequest(target, "GET", `presence/${c.uid}`, undefined, counters);
        presenceMs.push(w.ms + r.ms);
      } catch (_) {}
    })
  );

  // 3. Chat send & read latency on isolated emulator test channel
  const chatChannelPath = `public_chat/loadtest_${runId}`;
  await Promise.all(
    clients.map(async (c, idx) => {
      try {
        const w = await emuRequest(
          target,
          "POST",
          chatChannelPath,
          {
            uid: c.uid,
            alias: c.alias,
            text: `Load test ping #${idx + 1}`,
            ts: Date.now()
          },
          counters
        );
        const r = await emuRequest(target, "GET", chatChannelPath, undefined, counters);
        chatMs.push(w.ms + r.ms);
      } catch (_) {}
    })
  );

  // 4. Cloud save write latency
  await Promise.all(
    clients.map(async (c) => {
      try {
        const savePath = `player_saves/${c.uid}`;
        const w = await emuRequest(
          target,
          "PUT",
          savePath,
          {
            ownerUid: c.uid,
            schemaVersion: 2,
            revision: 1,
            updatedAt: Date.now(),
            version: "30.0.0",
            snapshot: {
              th_living_world_v1: JSON.stringify({ eraId: "sukhothai", cityId: "skt_capital", posX: 60, posY: 60, level: 2 })
            }
          },
          counters
        );
        saveMs.push(w.ms);
      } catch (_) {}
    })
  );

  // 5. Cleanup synthetic load test data in Emulator
  await Promise.all([
    emuRequest(target, "DELETE", chatChannelPath, undefined, counters).catch(() => {}),
    ...clients.map((c) => emuRequest(target, "DELETE", `presence/${c.uid}`, undefined, counters).catch(() => {})),
    ...clients.map((c) => emuRequest(target, "DELETE", `player_saves/${c.uid}`, undefined, counters).catch(() => {})),
    ...clients.map((c) => emuRequest(target, "DELETE", `player_accounts/acct_${c.uid}`, undefined, counters).catch(() => {}))
  ]);

  return {
    tier: clientCount,
    login: summarizeLatencies(loginMs),
    presence: summarizeLatencies(presenceMs),
    chat: summarizeLatencies(chatMs),
    save: summarizeLatencies(saveMs),
    reads: counters.reads,
    writes: counters.writes,
    failed: counters.failed
  };
}

function runSelfTest() {
  const blockedCases = [
    { host: "thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app", project: "demo-test" },
    { host: "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app", project: "thai-history-game-b7bda" },
    { host: "127.0.0.1:9000", project: "thai-history-game-b7bda" },
    { host: "example.com:9000", project: "demo-thai-history-game" },
    { host: "my-app.firebaseio.com", project: "demo-thai-history-game" }
  ];

  for (const tc of blockedCases) {
    let blocked = false;
    try {
      assertEmulatorTargetSafe(tc.host, tc.project);
    } catch (err) {
      if (String(err.message || "").includes("PRODUCTION_GUARD")) blocked = true;
    }
    if (!blocked) {
      throw new Error(`SELF-TEST FAILED: Expected Production Guard to block host="${tc.host}" project="${tc.project}"`);
    }
  }

  const allowed = assertEmulatorTargetSafe("127.0.0.1:9000", "demo-thai-history-game");
  if (allowed.baseUrl !== "http://127.0.0.1:9000" || allowed.projectId !== "demo-thai-history-game") {
    throw new Error("SELF-TEST FAILED: Valid emulator target was not accepted.");
  }

  const sampleStats = summarizeLatencies([12, 18, 25, 40, 55]);
  if (sampleStats.count !== 5 || sampleStats.maxMs !== 55) {
    throw new Error("SELF-TEST FAILED: Latency summary mismatch.");
  }

  console.log("LOAD_TEST_SELF_TEST OK: Production guard blocked 5/5 unsafe targets and accepted local demo-* Emulator.");
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.selfTest) {
    runSelfTest();
    return;
  }

  const target = assertEmulatorTargetSafe(opts.host, opts.project);
  console.log(`=== THAI HISTORY v30.0.0 Firebase Emulator Load Test ===`);
  console.log(`Target Emulator: ${target.baseUrl} (project: ${target.projectId})`);
  console.log(`Client Tiers: ${opts.tiers.join(", ")}`);

  // Quick connectivity check to local Emulator before starting tiers
  try {
    const probe = await fetch(`${target.baseUrl}/.json?ns=${encodeURIComponent(target.projectId)}&shallow=true`);
    if (!probe.ok && probe.status !== 401) {
      throw new Error(`Unexpected HTTP ${probe.status}`);
    }
  } catch (err) {
    console.error(`Emulator not reachable at ${target.baseUrl}. Start Firebase Database Emulator first (requires Java 17+).`);
    console.error(`Details: ${err.message}`);
    process.exit(1);
  }

  const results = [];
  for (const tier of opts.tiers) {
    const r = await runTier(target, tier);
    results.push(r);
    console.log(
      `Tier ${r.tier} clients -> Login avg=${r.login.avgMs}ms p95=${r.login.p95Ms}ms | ` +
        `Presence avg=${r.presence.avgMs}ms p95=${r.presence.p95Ms}ms | ` +
        `Chat avg=${r.chat.avgMs}ms p95=${r.chat.p95Ms}ms | ` +
        `Save avg=${r.save.avgMs}ms p95=${r.save.p95Ms}ms | ` +
        `Reads=${r.reads} Writes=${r.writes} Failed=${r.failed}`
    );
  }

  const totalFailed = results.reduce((sum, r) => sum + r.failed, 0);
  console.log(`=== Load Test Completed: ${results.length} tiers executed, total failed ops = ${totalFailed} ===`);
  if (totalFailed > 0) process.exit(1);
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));
if (isMain) {
  main().catch((err) => {
    console.error(err.message || err);
    process.exit(2);
  });
}
