#!/usr/bin/env node
/**
 * THAI HISTORY – LIFE THROUGH TIME (v14.11 Firebase Realtime Database Rules Emulator Test Suite)
 * Runs locally against Firebase Local Emulator Suite (never writes to Production).
 *
 * Usage:
 *   npm install
 *   npx firebase emulators:exec --only database --project demo-thai-history-game "node rules_emulator_test.mjs"
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { ref, get, set, update, remove } from "firebase/database";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RULES_PATH = path.join(__dirname, "firebase_rules_v14_11.json");
const ADMIN_UID = "rlruYYwU5ZMJiVQYBv61oT87wPo1";
const HOST_UID = "uid_host_001";
const MEMBER_UID = "uid_member_002";
const SPEC_UID = "uid_spec_003";
const STRANGER_UID = "uid_stranger_004";

const VALID_CODE_35 = "GRP0123456789ABCDEF0123456789ABCDEF";
const VALID_KEY_39 = "GRP_" + VALID_CODE_35;
const LEGACY_KEY_16 = "GRP_GRP7K9M2X4P8";

const results = [];
async function runCase(group, name, fn) {
  try {
    await fn();
    results.push({ group, name, status: "PASS" });
    console.log(`[PASS] ${group} :: ${name}`);
  } catch (err) {
    results.push({ group, name, status: "FAIL", error: err && err.message ? err.message : String(err) });
    console.error(`[FAIL] ${group} :: ${name} -> ${err && err.message ? err.message : err}`);
  }
}

async function main() {
  const rulesText = fs.readFileSync(RULES_PATH, "utf8");
  const testEnv = await initializeTestEnvironment({
    projectId: "demo-thai-history-game",
    database: {
      host: "127.0.0.1",
      port: 9000,
      rules: rulesText
    }
  });

  const unauthDb = () => testEnv.unauthenticatedContext().database();
  const dbAs = (uid) => testEnv.authenticatedContext(uid).database();

  try {
    // Seed baseline data using security rules disabled
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.database();
      await set(ref(db, "platform_meta"), { version: "14.11" });
      await set(ref(db, "public_rooms/" + VALID_KEY_39), { code: VALID_CODE_35, name: "Public Test", hostUid: HOST_UID });
      await set(ref(db, "duels/" + LEGACY_KEY_16), {
        type: "group_room",
        code: "GRP7K9M2X4P8",
        name: "Legacy v14.10 Room",
        visibility: "private",
        hostUid: HOST_UID,
        createdAt: Date.now(),
        members: {
          [HOST_UID]: { uid: HOST_UID, name: "Host", isHost: true, active: true, spectator: false },
          [MEMBER_UID]: { uid: MEMBER_UID, name: "OldMember", isHost: false, active: true, spectator: false }
        }
      });
      await set(ref(db, "live_poll"), {
        active_poll_id: "round_1",
        question: "Test Poll",
        opts: ["A", "B", "C"],
        votes: { legacy_uid_1: { choice: 0, ts: 1700000000000 } }
      });
      await set(ref(db, "guilds/ayutthaya"), 100);
    });

    // A. Authentication
    await runCase("A.Auth", "Unauthenticated read of duels denied", () =>
      assertFails(get(ref(unauthDb(), "duels")))
    );
    await runCase("A.Auth", "Unauthenticated read of live_poll denied", () =>
      assertFails(get(ref(unauthDb(), "live_poll")))
    );
    await runCase("A.Auth", "Authenticated read of live_poll allowed", () =>
      assertSucceeds(get(ref(dbAs(MEMBER_UID), "live_poll")))
    );
    await runCase("A.Auth", "Unauthenticated read of bug_reports denied", () =>
      assertFails(get(ref(unauthDb(), "bug_reports")))
    );
    await runCase("A.Auth", "Admin UID read of bug_reports allowed", () =>
      assertSucceeds(get(ref(dbAs(ADMIN_UID), "bug_reports")))
    );

    // B. Group Room (128-bit invite code + legacy migration + anti-forging)
    await runCase("B.GroupRoom", "Host creates 128-bit 39-char room succeeds", () =>
      assertSucceeds(set(ref(dbAs(HOST_UID), "duels/" + VALID_KEY_39), {
        type: "group_room",
        code: VALID_CODE_35,
        name: "Ayutthaya Room",
        visibility: "private",
        hostUid: HOST_UID,
        createdAt: Date.now(),
        members: {
          [HOST_UID]: { uid: HOST_UID, name: "Host", isHost: true, active: true, spectator: false, ready: true }
        }
      }))
    );
    await runCase("B.GroupRoom", "Creating room with mismatched path vs code denied", () =>
      assertFails(set(ref(dbAs(HOST_UID), "duels/GRP_GRPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"), {
        type: "group_room",
        code: VALID_CODE_35,
        name: "Forged Path",
        hostUid: HOST_UID,
        createdAt: Date.now()
      }))
    );
    await runCase("B.GroupRoom", "Stranger without invite code cannot read legacy private room", () =>
      assertFails(get(ref(dbAs(STRANGER_UID), "duels/" + LEGACY_KEY_16)))
    );
    await runCase("B.GroupRoom", "Existing member can still read legacy private room", () =>
      assertSucceeds(get(ref(dbAs(MEMBER_UID), "duels/" + LEGACY_KEY_16)))
    );
    await runCase("B.GroupRoom", "Authenticated bearer with valid 39-char 128-bit code can read & join", async () => {
      await assertSucceeds(get(ref(dbAs(MEMBER_UID), "duels/" + VALID_KEY_39)));
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `duels/${VALID_KEY_39}/members/${MEMBER_UID}`), {
        uid: MEMBER_UID, name: "Player2", isHost: false, spectator: false, active: true, ready: false, joinedAt: Date.now()
      }));
    });
    await runCase("B.GroupRoom", "Member cannot join non-existent room", () =>
      assertFails(set(ref(dbAs(MEMBER_UID), `duels/GRP_GRPFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF/members/${MEMBER_UID}`), {
        uid: MEMBER_UID, name: "Ghost", spectator: false, active: true
      }))
    );
    await runCase("B.GroupRoom", "Member cannot forge isHost: true", () =>
      assertFails(set(ref(dbAs(MEMBER_UID), `duels/${VALID_KEY_39}/members/${MEMBER_UID}`), {
        uid: MEMBER_UID, name: "Player2", isHost: true, spectator: false, active: true
      }))
    );
    await runCase("B.GroupRoom", "Member cannot write another UID's member record", () =>
      assertFails(set(ref(dbAs(MEMBER_UID), `duels/${VALID_KEY_39}/members/${STRANGER_UID}`), {
        uid: STRANGER_UID, name: "Hijack", spectator: false, active: true
      }))
    );

    // C. Spectator Authorization
    await runCase("C.Spectator", "Host sets SPEC_UID in spectators/$uid succeeds", () =>
      assertSucceeds(set(ref(dbAs(HOST_UID), `duels/${VALID_KEY_39}/spectators/${SPEC_UID}`), true))
    );
    await runCase("C.Spectator", "Non-host cannot write spectators/$uid", () =>
      assertFails(set(ref(dbAs(MEMBER_UID), `duels/${VALID_KEY_39}/spectators/${SPEC_UID}`), false))
    );
    await runCase("C.Spectator", "User in spectators/$uid cannot join with spectator: false", () =>
      assertFails(set(ref(dbAs(SPEC_UID), `duels/${VALID_KEY_39}/members/${SPEC_UID}`), {
        uid: SPEC_UID, name: "Spec", spectator: false, active: true
      }))
    );
    await runCase("C.Spectator", "User in spectators/$uid joins with spectator: true succeeds", () =>
      assertSucceeds(set(ref(dbAs(SPEC_UID), `duels/${VALID_KEY_39}/members/${SPEC_UID}`), {
        uid: SPEC_UID, name: "Spec", spectator: true, active: true, ready: false
      }))
    );
    await runCase("C.Spectator", "Spectator cannot flip own spectator: true to false", () =>
      assertFails(update(ref(dbAs(SPEC_UID), `duels/${VALID_KEY_39}/members/${SPEC_UID}`), { spectator: false }))
    );
    await runCase("C.Spectator", "Spectator cannot delete own member record to bypass lock", () =>
      assertFails(remove(ref(dbAs(SPEC_UID), `duels/${VALID_KEY_39}/members/${SPEC_UID}`)))
    );

    // D. Co-op & Leave Room
    await runCase("D.Coop", "Host starts coop mission succeeds", () =>
      assertSucceeds(set(ref(dbAs(HOST_UID), `duels/${VALID_KEY_39}/coop`), {
        scenarioId: "ayutthaya_flood", stageIdx: 0, supplies: 60, morale: 60, community: 60, completed: false, updatedAt: Date.now()
      }))
    );
    await runCase("D.Coop", "Non-host cannot overwrite coop mission", () =>
      assertFails(set(ref(dbAs(MEMBER_UID), `duels/${VALID_KEY_39}/coop`), { scenarioId: "hack", stageIdx: 99 }))
    );
    await runCase("D.Coop", "Active member casts own coop vote succeeds", () =>
      assertSucceeds(set(ref(dbAs(MEMBER_UID), `duels/${VALID_KEY_39}/coop/votes/${MEMBER_UID}`), {
        uid: MEMBER_UID, name: "Player2", choiceId: "a", ts: Date.now()
      }))
    );
    await runCase("D.Coop", "Spectator casting coop vote denied", () =>
      assertFails(set(ref(dbAs(SPEC_UID), `duels/${VALID_KEY_39}/coop/votes/${SPEC_UID}`), {
        uid: SPEC_UID, name: "Spec", choiceId: "a", ts: Date.now()
      }))
    );
    await runCase("D.Coop", "Member leaves room (active: false) succeeds & then cannot vote", async () => {
      await assertSucceeds(update(ref(dbAs(MEMBER_UID), `duels/${VALID_KEY_39}/members/${MEMBER_UID}`), {
        active: false, ready: false, leftAt: Date.now()
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `duels/${VALID_KEY_39}/coop/votes/${MEMBER_UID}`), {
        uid: MEMBER_UID, name: "Player2", choiceId: "b", ts: Date.now()
      }));
    });

    // E. Live Poll
    await runCase("E.LivePoll", "UID votes once in round_1 succeeds, duplicate denied", async () => {
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `live_poll/rounds/round_1/votes/${MEMBER_UID}`), {
        choice: 1, ts: Date.now()
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `live_poll/rounds/round_1/votes/${MEMBER_UID}`), {
        choice: 2, ts: Date.now()
      }));
    });
    await runCase("E.LivePoll", "Arbitrary unregistered pollId denied; admin-activated round_2 allowed", async () => {
      await assertFails(set(ref(dbAs(MEMBER_UID), `live_poll/rounds/fake_poll_999/votes/${MEMBER_UID}`), {
        choice: 0, ts: Date.now()
      }));
      await assertSucceeds(set(ref(dbAs(ADMIN_UID), "live_poll/active_poll_id"), "round_2"));
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `live_poll/rounds/round_2/votes/${MEMBER_UID}`), {
        choice: 0, ts: Date.now()
      }));
    });
    await runCase("E.LivePoll", "Non-admin cannot write aggregate or another UID vote", async () => {
      await assertFails(set(ref(dbAs(MEMBER_UID), "live_poll/opt_0"), 999));
      await assertFails(set(ref(dbAs(MEMBER_UID), `live_poll/rounds/round_2/votes/${STRANGER_UID}`), {
        choice: 0, ts: Date.now()
      }));
    });

    // F. Counter & Guild
    await runCase("F.Guild", "Valid +50 increment allowed, +51 and non-number denied", async () => {
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), "guilds/ayutthaya"), 150));
      await assertFails(set(ref(dbAs(MEMBER_UID), "guilds/ayutthaya"), 201));
      await assertFails(set(ref(dbAs(MEMBER_UID), "guilds/ayutthaya"), "hack"));
      await assertFails(set(ref(dbAs(MEMBER_UID), "guilds/unknown_guild"), 50));
    });
    await runCase("F.Guild", "guild_contributions create-only allows 1st and blocks 2nd", async () => {
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `guild_contributions/ayutthaya/${MEMBER_UID}`), {
        points: 50, ts: Date.now()
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `guild_contributions/ayutthaya/${MEMBER_UID}`), {
        points: 50, ts: Date.now()
      }));
    });

    // G. Chat & Events
    await runCase("G.ChatEvent", "Host posts to duels_chat succeeds; departed member & stranger denied", async () => {
      await assertSucceeds(set(ref(dbAs(HOST_UID), `duels_chat/${VALID_KEY_39}/msg1`), {
        sender: "Host", text: "สวัสดีทุกคน", ts: Date.now(), uid: HOST_UID
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `duels_chat/${VALID_KEY_39}/msg2`), {
        sender: "Player2", text: "I left", ts: Date.now(), uid: MEMBER_UID
      }));
      await assertFails(set(ref(dbAs(STRANGER_UID), `duels_chat/${VALID_KEY_39}/msg3`), {
        sender: "Stranger", text: "Intruder", ts: Date.now(), uid: STRANGER_UID
      }));
    });
    await runCase("G.ChatEvent", "Oversized chat text > 300 chars and spoofed uid denied", async () => {
      await assertFails(set(ref(dbAs(HOST_UID), `duels_chat/${VALID_KEY_39}/msg_big`), {
        sender: "Host", text: "x".repeat(301), ts: Date.now(), uid: HOST_UID
      }));
      await assertFails(set(ref(dbAs(HOST_UID), `duels_chat/${VALID_KEY_39}/msg_spoof`), {
        sender: "Host", text: "hi", ts: Date.now(), uid: MEMBER_UID
      }));
    });
    await runCase("G.ChatEvent", "Whitelisted event succeeds; unknown type & extra field denied", async () => {
      await assertSucceeds(set(ref(dbAs(HOST_UID), `duels/${VALID_KEY_39}/events/ev1`), {
        type: "sync_ping", uid: HOST_UID, sender: "Host", ts: Date.now(), note: "ok"
      }));
      await assertFails(set(ref(dbAs(HOST_UID), `duels/${VALID_KEY_39}/events/ev2`), {
        type: "arbitrary_admin_cmd", uid: HOST_UID, sender: "Host", ts: Date.now()
      }));
      await assertFails(set(ref(dbAs(HOST_UID), `duels/${VALID_KEY_39}/events/ev3`), {
        type: "sync_ping", uid: HOST_UID, sender: "Host", ts: Date.now(), extraInjected: true
      }));
    });
  } finally {
    await testEnv.cleanup();
  }

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  console.log(`\n=== FIREBASE RULES EMULATOR SUMMARY: ${passed} PASS, ${failed} FAIL (${results.length} TOTAL) ===`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Fatal emulator test error:", err);
  process.exit(1);
});
