#!/usr/bin/env node
/**
 * THAI HISTORY – LIFE THROUGH TIME (v18.0.0 Firebase Realtime Database Rules Emulator Test Suite)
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
const RULES_PATH = path.join(__dirname, "firebase_rules_v15_8.json");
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

    // === Group H: v18.0.0 Private UID Saves, Accounts & Inbox Ownership ===
    await runCase("H.Account", "Owner A reads/writes own player_saves with strictly increasing revision; same revision & rollback & Stranger B denied", async () => {
      await assertSucceeds(set(ref(dbAs(HOST_UID), `player_saves/${HOST_UID}`), {
        accountName: "PlayerA", revision: 1, updatedAt: Date.now(), schemaVersion: 2, snapshot: {}
      }));
      await assertSucceeds(get(ref(dbAs(HOST_UID), `player_saves/${HOST_UID}`)));
      await assertFails(get(ref(dbAs(STRANGER_UID), `player_saves/${HOST_UID}`)));
      await assertFails(set(ref(dbAs(STRANGER_UID), `player_saves/${HOST_UID}`), {
        accountName: "Hijack", revision: 2, updatedAt: Date.now(), snapshot: {}
      }));
      // Revision rollback denied
      await assertFails(set(ref(dbAs(HOST_UID), `player_saves/${HOST_UID}`), {
        accountName: "PlayerA", revision: 0, updatedAt: Date.now(), snapshot: {}
      }));
      // Same revision concurrent overwrite denied
      await assertFails(set(ref(dbAs(HOST_UID), `player_saves/${HOST_UID}`), {
        accountName: "PlayerA", revision: 1, updatedAt: Date.now(), snapshot: {}
      }));
      // Strictly incremented revision succeeds
      await assertSucceeds(set(ref(dbAs(HOST_UID), `player_saves/${HOST_UID}`), {
        accountName: "PlayerA", revision: 2, updatedAt: Date.now(), snapshot: {}
      }));
    });

    await runCase("H.Inbox", "Normal players blocked from gift/market_sale/reward/gold_transfer/gold; allowed social allowlist only; owner delete preserved", async () => {
      const now = Date.now();
      // Financial kinds & gold field must be denied for normal players
      await assertFails(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/bad_gift`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "gift", gold: 50, text: "free gold", ts: now
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/bad_sale`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "market_sale", gold: 999, text: "fake sale", ts: now
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/bad_reward`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "reward", text: "fake reward", ts: now
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/bad_transfer`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "gold_transfer", text: "fake transfer", ts: now
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/bad_gold_field`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "greeting", gold: 25, text: "smuggled gold", ts: now
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/bad_long_text`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "greeting", text: "ก".repeat(241), ts: now
      }));
      // Social allowlist kinds succeed
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/soc_greet`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "greeting", text: "สวัสดีครับ", ts: now
      }));
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/soc_friend`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "friend_invite", text: "ขอเป็นเพื่อนครับ", ts: now + 1
      }));
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/soc_party`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "party_invite", text: "ชวนเข้าปาร์ตี้", ts: now + 2
      }));
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}/soc_meet`), {
        fromAlias: "FriendB", fromUid: MEMBER_UID, kind: "meet_invite", text: "ชวนมาเจอกันที่ลานเมือง", ts: now + 3
      }));
      // Privacy & ownership
      await assertFails(get(ref(dbAs(MEMBER_UID), `player_inbox/${HOST_UID}`)));
      await assertFails(remove(ref(dbAs(STRANGER_UID), `player_inbox/${HOST_UID}/soc_greet`)));
      await assertSucceeds(get(ref(dbAs(HOST_UID), `player_inbox/${HOST_UID}`)));
      await assertSucceeds(remove(ref(dbAs(HOST_UID), `player_inbox/${HOST_UID}/soc_greet`)));
    });

    // === Group I: v18.0.0 Market, PvP & World Boss Integrity ===
    await runCase("I.Market", "Seller creates open listing; non-owner cannot edit/delete; buyer can purchase open -> sold", async () => {
      const listing = {
        sellerAlias: "SellerA", sellerUid: HOST_UID, sellerAcctKey: HOST_UID,
        itemId: "rice", itemName: "ข้าวหอมมะลิ", price: 50, status: "open", ts: Date.now()
      };
      await assertSucceeds(set(ref(dbAs(HOST_UID), "online_market/list1"), listing));
      // Non-owner cannot tamper with price or delete
      await assertFails(set(ref(dbAs(STRANGER_UID), "online_market/list1"), { ...listing, price: 5 }));
      await assertFails(remove(ref(dbAs(STRANGER_UID), "online_market/list1")));
      // Buyer purchases open -> sold with unchanged price/seller
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), "online_market/list1"), {
        ...listing, status: "sold", buyerUid: MEMBER_UID, buyerAlias: "BuyerB", soldAt: Date.now()
      }));
      // Second buyer cannot re-buy sold listing
      await assertFails(set(ref(dbAs(STRANGER_UID), "online_market/list1"), {
        ...listing, status: "sold", buyerUid: STRANGER_UID, buyerAlias: "BuyerC", soldAt: Date.now()
      }));
    });

    await runCase("I.PvP", "Host creates duel, Guest joins, non-participant and out-of-turn writes denied", async () => {
      const now = Date.now();
      const duel = {
        id: "pvp_1", hostAlias: "HostA", hostUid: HOST_UID, guestAlias: "", guestUid: "",
        hostHp: 120, guestHp: 120, turnAlias: "HostA", turnUid: HOST_UID,
        status: "waiting", winnerAlias: "", updatedAt: now
      };
      await assertSucceeds(set(ref(dbAs(HOST_UID), "pvp_duels/pvp_1"), duel));
      const activeDuel = { ...duel, guestAlias: "GuestB", guestUid: MEMBER_UID, status: "active", updatedAt: now + 10 };
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), "pvp_duels/pvp_1"), activeDuel));
      // Stranger cannot modify duel
      await assertFails(set(ref(dbAs(STRANGER_UID), "pvp_duels/pvp_1"), { ...activeDuel, hostHp: 0, status: "finished", updatedAt: now + 20 }));
      // Guest cannot play during Host's turn
      await assertFails(set(ref(dbAs(MEMBER_UID), "pvp_duels/pvp_1"), { ...activeDuel, hostHp: 90, turnUid: HOST_UID, updatedAt: now + 20 }));
      // Stranger cannot join an already active duel (anti-double-duel)
      await assertFails(set(ref(dbAs(STRANGER_UID), "pvp_duels/pvp_1"), { ...activeDuel, guestUid: STRANGER_UID, guestAlias: "Hijack", updatedAt: now + 22 }));
      // Host cannot inflate own HP during turn
      await assertFails(set(ref(dbAs(HOST_UID), "pvp_duels/pvp_1"), { ...activeDuel, hostHp: 250, guestHp: 95, turnAlias: "GuestB", turnUid: MEMBER_UID, updatedAt: now + 24 }));
      // Host plays valid turn and hands turnUid to Guest
      await assertSucceeds(set(ref(dbAs(HOST_UID), "pvp_duels/pvp_1"), { ...activeDuel, guestHp: 95, turnAlias: "GuestB", turnUid: MEMBER_UID, updatedAt: now + 25 }));
    });

    await runCase("I.WorldBoss", "Bounded hit <=250 succeeds; arbitrary instant-kill overwrite denied", async () => {
      const now = Date.now();
      await assertSucceeds(set(ref(dbAs(HOST_UID), "world_boss"), {
        bossIndex: 0, name: "Boss1", hp: 1000, maxHp: 1000, updatedAt: now, lastAttackerUid: HOST_UID
      }));
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), "world_boss"), {
        bossIndex: 0, name: "Boss1", hp: 920, maxHp: 1000, updatedAt: now + 50, lastAttackerUid: MEMBER_UID
      }));
      await assertFails(set(ref(dbAs(STRANGER_UID), "world_boss"), {
        bossIndex: 0, name: "Boss1", hp: 0, maxHp: 1000, updatedAt: now + 100, lastAttackerUid: STRANGER_UID
      }));
    });

    await runCase("I.Chat", "free_table requires matching auth.uid; chat_rate_limit enforces 2s cooldown", async () => {
      const now = Date.now();
      await assertSucceeds(set(ref(dbAs(HOST_UID), "free_table/m1"), {
        alias: "HostA", text: "สวัสดี", ts: now, uid: HOST_UID
      }));
      await assertFails(set(ref(dbAs(HOST_UID), "free_table/m2"), {
        alias: "HostA", text: "ปลอม UID", ts: now, uid: STRANGER_UID
      }));
      await assertSucceeds(set(ref(dbAs(HOST_UID), `chat_rate_limit/${HOST_UID}`), now));
      await assertFails(set(ref(dbAs(HOST_UID), `chat_rate_limit/${HOST_UID}`), now + 500));
      await assertSucceeds(set(ref(dbAs(HOST_UID), `chat_rate_limit/${HOST_UID}`), now + 2500));
    });

    // === Group J: v30.0.0 Full MMORPG Nodes (player_accounts, presence, public_rooms, parties, friend_requests, chat_channels, voice_messages, detective_rooms) ===
    await runCase("J.PlayerAccounts", "Owner reads/writes own player_accounts; stranger denied reading pinHash or hijacking", async () => {
      const acctKey = "acct_1234567890abcdef";
      const rec = { accountName: "Somchai", pinHash: "0123456789abcdef", ownerUid: HOST_UID, updatedAt: Date.now() };
      await assertSucceeds(set(ref(dbAs(HOST_UID), `player_accounts/${acctKey}`), rec));
      await assertSucceeds(get(ref(dbAs(HOST_UID), `player_accounts/${acctKey}`)));
      await assertFails(get(ref(dbAs(STRANGER_UID), `player_accounts/${acctKey}`)));
      await assertFails(set(ref(dbAs(STRANGER_UID), `player_accounts/${acctKey}`), { ...rec, ownerUid: STRANGER_UID }));
      await assertFails(set(ref(dbAs(HOST_UID), `player_accounts/${acctKey}`), { ...rec, ownerUid: MEMBER_UID }));
      await assertSucceeds(get(ref(dbAs(ADMIN_UID), `player_accounts/${acctKey}`)));
    });

    await runCase("J.Presence", "Multi-tab presence/$uid/$connectionId allows own connections, enforces locationHidden masking, and blocks spoofing", async () => {
      const now = Date.now();
      await assertSucceeds(set(ref(dbAs(HOST_UID), `presence/${HOST_UID}/conn_tab_0001`), {
        alias: "HostA", eraId: "sukhothai", cityId: "skt_capital", cityName: "กรุงสุโขทัย",
        roomId: "square", roomName: "ลานกลางเมือง", locationHidden: false, x: 70, y: 70, level: 5, ts: now
      }));
      // Second tab of same UID succeeds independently
      await assertSucceeds(set(ref(dbAs(HOST_UID), `presence/${HOST_UID}/conn_tab_0002`), {
        alias: "HostA", eraId: "sukhothai", cityId: "skt_capital", cityName: "กรุงสุโขทัย",
        roomId: "square", roomName: "ลานกลางเมือง", locationHidden: false, x: 75, y: 70, level: 5, ts: now + 50
      }));
      // Valid locationHidden: true requires hidden era/city/room and x=0, y=0
      await assertSucceeds(set(ref(dbAs(HOST_UID), `presence/${HOST_UID}/conn_tab_0001`), {
        alias: "HostA", eraId: "hidden", cityId: "hidden", cityName: "ซ่อนตำแหน่ง",
        roomId: "hidden", roomName: "", locationHidden: true, x: 0, y: 0, level: 5, ts: now + 100
      }));
      // locationHidden: true with leaked real coordinates or cityId denied
      await assertFails(set(ref(dbAs(HOST_UID), `presence/${HOST_UID}/conn_tab_0001`), {
        alias: "HostA", eraId: "sukhothai", cityId: "skt_capital", cityName: "กรุงสุโขทัย",
        roomId: "square", roomName: "ลานกลางเมือง", locationHidden: true, x: 70, y: 70, level: 5, ts: now + 120
      }));
      // Short invalid connectionId denied
      await assertFails(set(ref(dbAs(HOST_UID), `presence/${HOST_UID}/bad`), {
        alias: "HostA", ts: now + 150
      }));
      // Stranger cannot spoof another UID's connection
      await assertFails(set(ref(dbAs(STRANGER_UID), `presence/${HOST_UID}/conn_tab_0001`), {
        alias: "Spoof", ts: now + 200
      }));
      // Removing only tab 1 leaves tab 2 intact
      await assertSucceeds(remove(ref(dbAs(HOST_UID), `presence/${HOST_UID}/conn_tab_0001`)));
      await assertSucceeds(get(ref(dbAs(MEMBER_UID), `presence/${HOST_UID}/conn_tab_0002`)));
    });

    await runCase("J.PublicRooms", "Host owns public_rooms entry; stranger cannot overwrite or delete", async () => {
      const roomCode = "GRP11112222333344445555666677778888";
      const roomKey = "GRP_" + roomCode;
      await assertSucceeds(set(ref(dbAs(HOST_UID), `public_rooms/${roomKey}`), {
        code: roomCode, name: "ทีมอยุธยา", hostUid: HOST_UID
      }));
      await assertFails(set(ref(dbAs(STRANGER_UID), `public_rooms/${roomKey}`), {
        code: roomCode, name: "ยึดห้อง", hostUid: STRANGER_UID
      }));
      await assertFails(remove(ref(dbAs(STRANGER_UID), `public_rooms/${roomKey}`)));
    });

    await runCase("J.Parties", "Party creation requires ^GRP_GRP[0-9A-F]{32}$ (rejects legacy PTY), enforces chat isolation & blocks ghost party join", async () => {
      const partyCode = "GRP00112233445566778899AABBCCDDEEFF";
      const partyId = "GRP_" + partyCode;
      const badPtyId = "GRP_PTY00112233445566778899AABBCCDDEEFF";
      const now = Date.now();
      // Legacy GRP_PTY key must be denied
      await assertFails(set(ref(dbAs(HOST_UID), `parties/${badPtyId}`), {
        code: "PTY00112233445566778899AABBCCDDEEFF", name: "ทีมรหัสเก่า", hostUid: HOST_UID, visibility: "public", ts: now
      }));
      // Valid make35CharCode() key ^GRP_GRP[0-9A-F]{32}$ succeeds
      await assertSucceeds(set(ref(dbAs(HOST_UID), `parties/${partyId}`), {
        code: partyCode, name: "ทีมสืบคดี", hostUid: HOST_UID, visibility: "private", ts: now
      }));
      // Stranger cannot read private party or party chat
      await assertFails(get(ref(dbAs(STRANGER_UID), `parties/${partyId}`)));
      await assertFails(get(ref(dbAs(STRANGER_UID), `parties/${partyId}/chat`)));
      // Member joins existing party, cannot join non-existent ghost party
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `parties/${partyId}/members/${MEMBER_UID}`), {
        uid: MEMBER_UID, alias: "MemberB", joinedAt: now + 10
      }));
      await assertFails(set(ref(dbAs(STRANGER_UID), `parties/GRP_GRPFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFE/members/${STRANGER_UID}`), {
        uid: STRANGER_UID, alias: "Ghost", joinedAt: now + 10
      }));
      // Member reads/writes party chat & sets 6-char detectiveCode; stranger denied
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `parties/${partyId}/chat/m1`), {
        alias: "MemberB", text: "พร้อมลุยคดีแล้ว", ts: now + 20, uid: MEMBER_UID
      }));
      await assertFails(set(ref(dbAs(STRANGER_UID), `parties/${partyId}/chat/m2`), {
        alias: "Stranger", text: "แอบส่ง", ts: now + 25, uid: STRANGER_UID
      }));
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `parties/${partyId}/detectiveCode`), "AB12CD"));
    });

    await runCase("J.FriendRequests", "Sender sends friend request; self-request, UID spoof & stranger read denied", async () => {
      const now = Date.now();
      await assertSucceeds(set(ref(dbAs(MEMBER_UID), `friend_requests/${HOST_UID}/${MEMBER_UID}`), {
        fromUid: MEMBER_UID, fromAlias: "MemberB", ts: now
      }));
      await assertFails(set(ref(dbAs(MEMBER_UID), `friend_requests/${MEMBER_UID}/${MEMBER_UID}`), {
        fromUid: MEMBER_UID, fromAlias: "Self", ts: now
      }));
      await assertFails(set(ref(dbAs(STRANGER_UID), `friend_requests/${HOST_UID}/${MEMBER_UID}`), {
        fromUid: MEMBER_UID, fromAlias: "Spoof", ts: now
      }));
      await assertFails(get(ref(dbAs(STRANGER_UID), `friend_requests/${HOST_UID}`)));
      await assertSucceeds(get(ref(dbAs(HOST_UID), `friend_requests/${HOST_UID}`)));
      await assertSucceeds(remove(ref(dbAs(HOST_UID), `friend_requests/${HOST_UID}/${MEMBER_UID}`)));
    });

    await runCase("J.ChatChannels", "Valid world/room channels allow own UID; spoofed UID, illegal channels & chat_rate_limit spam denied", async () => {
      const now = Date.now();
      // Reset rate limit timestamp to > 2s ago for clean baseline
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await set(ref(ctx.database(), `chat_rate_limit/${HOST_UID}`), now - 5000);
      });
      await assertSucceeds(set(ref(dbAs(HOST_UID), "chat_channels/world/msg_w1"), {
        alias: "HostA", text: "สวัสดีโลกสยาม", ts: now, uid: HOST_UID
      }));
      await assertSucceeds(set(ref(dbAs(HOST_UID), "chat_channels/room_skt_capital/msg_r1"), {
        alias: "HostA", text: "สวัสดีสุโขทัย", ts: now, uid: HOST_UID
      }));
      await assertFails(set(ref(dbAs(HOST_UID), "chat_channels/world/msg_spoof"), {
        alias: "HostA", text: "ปลอม UID", ts: now, uid: MEMBER_UID
      }));
      await assertFails(set(ref(dbAs(HOST_UID), "chat_channels/admin_secret/msg_bad"), {
        alias: "HostA", text: "ช่องเถื่อน", ts: now, uid: HOST_UID
      }));
      // Server-enforced chat_rate_limit blocks rapid spam within 2s on chat_channels
      await assertSucceeds(set(ref(dbAs(HOST_UID), `chat_rate_limit/${HOST_UID}`), now));
      await assertFails(set(ref(dbAs(HOST_UID), "chat_channels/world/msg_spam"), {
        alias: "HostA", text: "สแปมทันที", ts: now + 200, uid: HOST_UID
      }));
      // Once rate limit timestamp is >= 2s old, posting succeeds again
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await set(ref(ctx.database(), `chat_rate_limit/${HOST_UID}`), now - 3000);
      });
      await assertSucceeds(set(ref(dbAs(HOST_UID), "chat_channels/world/msg_after_cd"), {
        alias: "HostA", text: "ส่งใหม่หลังครบคูลดาวน์", ts: now + 2500, uid: HOST_UID
      }));
    });

    await runCase("J.VoiceMessages", "Valid audio <=200KB allowed; oversized/non-audio & deleting fresh message denied; expired >24h GC allowed", async () => {
      const now = Date.now();
      await assertSucceeds(set(ref(dbAs(HOST_UID), `voice_messages/${HOST_UID}`), {
        name: "HostA", audio: "data:audio/webm;base64,AAAA", ts: now
      }));
      await assertFails(set(ref(dbAs(HOST_UID), `voice_messages/${HOST_UID}`), {
        name: "HostA", audio: "https://evil.example/x.mp3", ts: now
      }));
      await assertFails(set(ref(dbAs(HOST_UID), `voice_messages/${HOST_UID}`), {
        name: "HostA", audio: "data:audio/webm;base64," + "A".repeat(200001), ts: now
      }));
      // Stranger cannot delete fresh voice message
      await assertFails(remove(ref(dbAs(STRANGER_UID), `voice_messages/${HOST_UID}`)));
      // Seed expired voice message (>24h) -> client-side GC by authenticated player succeeds
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await set(ref(ctx.database(), `voice_messages/${MEMBER_UID}`), {
          name: "OldVoice", audio: "data:audio/webm;base64,BBBB", ts: now - 90000000
        });
      });
      await assertSucceeds(remove(ref(dbAs(STRANGER_UID), `voice_messages/${MEMBER_UID}`)));
    });

    await runCase("J.DetectiveRooms", "6-char room own note allowed; fresh delete by stranger denied; expired >7d GC allowed; root admin-only", async () => {
      const now = Date.now();
      await assertFails(get(ref(dbAs(STRANGER_UID), "detective_rooms")));
      await assertSucceeds(set(ref(dbAs(HOST_UID), `detective_rooms/AB12CD/${HOST_UID}`), {
        role: 0, note: "ตรวจพบหลักฐานจารึกสุโขทัย", ts: now
      }));
      await assertFails(remove(ref(dbAs(STRANGER_UID), `detective_rooms/AB12CD/${HOST_UID}`)));
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await set(ref(ctx.database(), `detective_rooms/AB12CD/${MEMBER_UID}`), {
          role: 1, note: "บันทึกเก่าเกิน 7 วัน", ts: now - 700000000
        });
      });
      await assertSucceeds(remove(ref(dbAs(STRANGER_UID), `detective_rooms/AB12CD/${MEMBER_UID}`)));
      await assertSucceeds(get(ref(dbAs(ADMIN_UID), "detective_rooms")));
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
