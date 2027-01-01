/* THAI HISTORY - LIFE THROUGH TIME (v26.0.0 Zero-Trust 5-Rank Staff Governance & Anti-Betrayal System)
 * 5 Classic Audio-MMO Ranks:
 *   5: developer (Super Admin UID locked strictly to rlruYYwU5ZMJiVQYBv61oT87wPo1 - cannot be appointed/revoked)
 *   4: master    (Senior ops, NO staff appoint/revoke, NO server wipe/reboot)
 *   3: admin     (Community moderation & announcements)
 *   2: builder   (World events, boss spawn, item testing - NO ban/kick/mute)
 *   1: moderator (Chat mute/unmute/kick/inspect ONLY)
 *   0: player    (Default for everyone; 0 staff appointed by default)
 *
 * Appoint commands (Developer ONLY):
 *   /newmaster <name_or_uid>  | /new master <name_or_uid>
 *   /newadmin <name_or_uid>   | /new admin <name_or_uid>
 *   /newbuilder <name_or_uid> | /new builder <name_or_uid>
 *   /newmoderator <name_or_uid> | /new moderator <name_or_uid> | /newmod <name_or_uid>
 *
 * Revoke commands (Developer ONLY):
 *   /masterkill <name_or_uid>    | /master kill <name_or_uid>
 *   /adminkill <name_or_uid>     | /admin kill <name_or_uid>
 *   /builderkill <name_or_uid>   | /builder kill <name_or_uid>
 *   /moderatorkill <name_or_uid> | /moderator kill <name_or_uid> | /modkill <name_or_uid>
 *   /revokeallstaff              | /staffkillall (Emergency revoke all staff)
 *
 * Info commands:
 *   /stafflist | /ranks | /myrank | /rankhelp | /staffhelp
 */
(function (root) {
  "use strict";

  var VERSION = "30.0.0";
  var SUPER_ADMIN_UID = "rlruYYwU5ZMJiVQYBv61oT87wPo1";
  var FB_BASE = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var STORAGE_KEY = "th_staff_roles_v26";
  var AUDIT_STORAGE_KEY = "th_staff_audit_v26";

  var RANK_DEFS = {
    developer: {
      id: "developer",
      level: 5,
      labelTh: "ผู้พัฒนาสูงสุด (Developer)",
      shortTh: "ผู้พัฒนา",
      appointable: false,
      commands: ["ALL", "newmaster", "newadmin", "newbuilder", "newmoderator", "masterkill", "adminkill", "builderkill", "moderatorkill", "revokeallstaff", "reboot", "restart", "garbage", "cleanup", "gc", "godmode", "maintenance", "servermail", "givegold", "setlevel", "setclass", "freeze", "unfreeze", "announce", "kick", "ban", "unban", "mute", "unmute", "spawnboss", "expmult", "tp", "give", "inspect", "status", "preflight"]
    },
    master: {
      id: "master",
      level: 4,
      labelTh: "มาสเตอร์ (Master)",
      shortTh: "มาสเตอร์",
      appointable: true,
      commands: ["announce", "kick", "ban", "unban", "mute", "unmute", "spawnboss", "expmult", "inspect", "status", "freeze", "unfreeze"]
    },
    admin: {
      id: "admin",
      level: 3,
      labelTh: "แอดมิน (Admin)",
      shortTh: "แอดมิน",
      appointable: true,
      commands: ["announce", "kick", "ban", "unban", "mute", "unmute", "inspect", "status"]
    },
    builder: {
      id: "builder",
      level: 2,
      labelTh: "นักสร้างโลก (Builder)",
      shortTh: "นักสร้างโลก",
      appointable: true,
      commands: ["tp", "spawnboss", "give", "inspect", "status"]
    },
    moderator: {
      id: "moderator",
      level: 1,
      labelTh: "ผู้ดูแลความเรียบร้อย (Moderator)",
      shortTh: "มอดเดอเรเตอร์",
      appointable: true,
      commands: ["mute", "unmute", "kick", "inspect"]
    },
    player: {
      id: "player",
      level: 0,
      labelTh: "ผู้เล่นทั่วไป (Player)",
      shortTh: "ผู้เล่นทั่วไป",
      appointable: false,
      commands: ["help", "who", "w", "whisper", "p", "g", "party", "guild", "mail", "trade", "heal", "repair", "quest", "wisdom", "detective", "map", "stamps", "jobs", "friend", "backup", "myrank", "rankhelp", "staffhelp", "stafflist", "ranks"]
    }
  };

  var VALID_APPOINTABLE = ["master", "admin", "builder", "moderator"];
  var staffMap = {};
  var localAudit = [];
  var publicLog = [];
  var PUBLIC_LOG_KEY = "th_staff_public_log_v27";
  var DEVELOPER_DISPLAY_NAME = "ปลื้ม (ผู้พัฒนาสูงสุด / GameMaster)";
  var emergencyConfirmPending = false;
  var emergencyConfirmTimer = null;

  function safeReadStorage(key, fallback) {
    try {
      if (root && root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.safeStorageGet === "function") {
        var v = root.ThaiHistoryPlatform.safeStorageGet(key);
        return v ? JSON.parse(v) : fallback;
      }
      if (typeof localStorage !== "undefined" && localStorage) {
        var raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      }
    } catch (_) {}
    return fallback;
  }

  function safeWriteStorage(key, val) {
    try {
      var str = JSON.stringify(val);
      if (root && root.ThaiHistoryPlatform && typeof root.ThaiHistoryPlatform.safeStorageSet === "function") {
        root.ThaiHistoryPlatform.safeStorageSet(key, str);
        return true;
      }
      if (typeof localStorage !== "undefined" && localStorage) {
        localStorage.setItem(key, str);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function loadLocalCache() {
    var saved = safeReadStorage(STORAGE_KEY, {});
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      staffMap = saved;
    } else {
      staffMap = {};
    }
    var aud = safeReadStorage(AUDIT_STORAGE_KEY, []);
    localAudit = Array.isArray(aud) ? aud.slice(0, 60) : [];
  }

  function saveLocalCache() {
    safeWriteStorage(STORAGE_KEY, staffMap);
    safeWriteStorage(AUDIT_STORAGE_KEY, localAudit.slice(0, 60));
  }

  function announce(msg, prio) {
    try {
      if (root && typeof root.announce === "function") {
        root.announce(msg, prio || "polite");
      }
    } catch (_) {}
  }

  function getAdminToken() {
    try {
      if (root && typeof root.ThaiHistoryGetAdminToken === "function") {
        return root.ThaiHistoryGetAdminToken() || "";
      }
    } catch (_) {}
    return "";
  }

  function getCurrentUid() {
    try {
      if (root && root.ThaiHistoryOnlineAccount && typeof root.ThaiHistoryOnlineAccount.getProfile === "function") {
        var p = root.ThaiHistoryOnlineAccount.getProfile();
        if (p && p.uid) return String(p.uid).trim();
      }
      if (root && typeof root.ThaiHistoryGetCurrentUid === "function") {
        var u = root.ThaiHistoryGetCurrentUid();
        if (u) return String(u).trim();
      }
    } catch (_) {}
    return "";
  }

  function isDeveloper(opts) {
    if (opts && opts.forceAdmin === true) return true;
    var uid = getCurrentUid();
    if (uid && uid === SUPER_ADMIN_UID) return true;
    try {
      if (root && root.ThaiHistoryOnline && typeof root.ThaiHistoryOnline.isSuperAdmin === "function") {
        if (root.ThaiHistoryOnline.isSuperAdmin()) return true;
      }
    } catch (_) {}
    return false;
  }

  function sanitizeTargetKey(rawTarget) {
    var s = String(rawTarget || "").trim();
    if (!s) return { ok: false, error: "กรุณาระบุชื่อผู้เล่นหรือรหัส UID ก่อนครับ" };
    if (s.length > 64) return { ok: false, error: "ชื่อหรือรหัสผู้เล่นยาวเกิน 64 ตัวอักษรครับ" };
    if (/[<>"'`\\/.#$[\]]/.test(s)) {
      return { ok: false, error: "ชื่อหรือรหัสผู้เล่นมีอักขระต้องห้ามเพื่อความปลอดภัยครับ" };
    }
    var low = s.toLowerCase();
    if (s === SUPER_ADMIN_UID || low === "developer" || low === "superadmin" || low === "ผู้พัฒนา") {
      return { ok: false, error: "ไม่สามารถแก้ไขหรือปลดตำแหน่งผู้พัฒนาสูงสุด (Developer) ได้ครับ" };
    }
    return { ok: true, key: s, lookupKey: low };
  }

  function normalizeRankName(rawRank) {
    var r = String(rawRank || "").trim().toLowerCase();
    if (r === "mod" || r === "moderator" || r === "มอด" || r === "ผู้ดูแลความเรียบร้อย") return "moderator";
    if (r === "builder" || r === "นักสร้าง" || r === "นักสร้างโลก") return "builder";
    if (r === "admin" || r === "แอดมิน") return "admin";
    if (r === "master" || r === "มาสเตอร์") return "master";
    if (r === "developer" || r === "dev" || r === "ผู้พัฒนา") return "developer";
    return "";
  }

  function pushAudit(action, target, detail, customReq) {
    var entry = {
      action: String(action || "staff").slice(0, 40),
      target: String(target || "-").slice(0, 64),
      reason: String(detail || "-").slice(0, 180),
      ts: Date.now()
    };
    localAudit.unshift(entry);
    if (localAudit.length > 60) localAudit = localAudit.slice(0, 60);
    saveLocalCache();
    fbWrite("POST", "admin_audit_log", entry, customReq).catch(function () { return null; });
    return entry;
  }

  function broadcastTransparency(actionType, text, customReq) {
    var msg = String(text || "").slice(0, 240);
    var rec = {
      type: String(actionType || "notice").slice(0, 32),
      text: msg,
      by: DEVELOPER_DISPLAY_NAME,
      ts: Date.now()
    };
    publicLog.unshift(rec);
    if (publicLog.length > 40) publicLog = publicLog.slice(0, 40);
    safeWriteStorage(PUBLIC_LOG_KEY, publicLog);
    // Broadcast live to ALL players on server + write immutable public transparency log
    try { if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") window.THRealAudio.playRealSfx("newadmin", { volume: 0.85 }); } catch (_) {}
    fbWrite("PUT", "admin_broadcast", { message: msg, text: msg, ts: rec.ts, by: DEVELOPER_DISPLAY_NAME, version: VERSION }, customReq).catch(function () { return null; });
    fbWrite("POST", "staff_public_log", rec, customReq).catch(function () { return null; });
    return rec;
  }

  function getFreshStaffAdminToken(forceRefresh) {
    try {
      if (typeof window !== "undefined" && typeof window.ThaiHistoryGetFreshAdminToken === "function") {
        return Promise.resolve(window.ThaiHistoryGetFreshAdminToken(!!forceRefresh)).then(function (t) {
          return typeof t === "string" ? t.trim() : "";
        });
      }
    } catch (_) {}
    return Promise.resolve(getAdminToken());
  }

  function fbWrite(method, path, payload, customReq, isRetry) {
    if (typeof customReq === "function") {
      try {
        return Promise.resolve(customReq(method, path, payload));
      } catch (e) {
        return Promise.reject(e);
      }
    }
    if (typeof fetch !== "function") {
      return Promise.resolve({ localOnly: true });
    }
    return getFreshStaffAdminToken(!!isRetry).then(function (tok) {
      if (!tok) return { localOnly: true };
      var url = FB_BASE + "/" + path + ".json?auth=" + encodeURIComponent(tok);
      var opts = { method: method, headers: { "Content-Type": "application/json" } };
      if (payload !== undefined && method !== "DELETE") opts.body = JSON.stringify(payload);
      return fetch(url, opts).then(function (r) {
        if (!r.ok) {
          if (!isRetry && (r.status === 400 || r.status === 401)) {
            return fbWrite(method, path, payload, null, true);
          }
          if (r.status === 401) {
            throw new Error("โทเคนผู้ดูแลระบบหมดอายุ (HTTP 401) กรุณายืนยันตัวตนบัญชี Google ผู้ดูแลระบบใหม่อีกครั้งครับ");
          }
          throw new Error("HTTP " + r.status);
        }
        return r.json();
      });
    });
  }

  function syncFromCloud(customFetch) {
    var fetcher = typeof customFetch === "function" ? customFetch : (typeof fetch === "function" ? fetch : null);
    if (!fetcher) return Promise.resolve(staffMap);
    var tok = getAdminToken();
    var qs = "?t=" + Date.now() + (tok ? "&auth=" + encodeURIComponent(tok) : "");
    return fetcher(FB_BASE + "/staff_roles.json" + qs)
      .then(function (r) {
        if (!r || !r.ok) return null;
        return r.json();
      })
      .then(function (data) {
        if (data && typeof data === "object") {
          var clean = {};
          Object.keys(data).forEach(function (k) {
            var rec = data[k];
            if (!rec || typeof rec !== "object") return;
            var rk = normalizeRankName(rec.rank);
            if (VALID_APPOINTABLE.indexOf(rk) >= 0 && k !== SUPER_ADMIN_UID) {
              clean[k] = {
                target: String(rec.target || k).slice(0, 64),
                rank: rk,
                appointedBy: SUPER_ADMIN_UID,
                ts: Number(rec.ts || Date.now())
              };
            }
          });
          staffMap = clean;
          saveLocalCache();
          renderStaffPanel();
        }
        return staffMap;
      })
      .catch(function () { return staffMap; });
  }

  function findEntryKey(targetRaw) {
    var s = String(targetRaw || "").trim();
    if (!s) return "";
    if (staffMap[s]) return s;
    var low = s.toLowerCase();
    var keys = Object.keys(staffMap);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k.toLowerCase() === low) return k;
      if (staffMap[k] && String(staffMap[k].target || "").toLowerCase() === low) return k;
    }
    return "";
  }

  function getUserRank(uidOrName, opts) {
    if (opts && opts.forceAdmin === true) return "developer";
    var id = String(uidOrName || "").trim();
    if (!id) {
      if (isDeveloper(opts)) return "developer";
      id = getCurrentUid();
    }
    if (!id) return "player";
    if (id === SUPER_ADMIN_UID) return "developer";
    var foundKey = findEntryKey(id);
    if (foundKey && staffMap[foundKey] && VALID_APPOINTABLE.indexOf(staffMap[foundKey].rank) >= 0) {
      return staffMap[foundKey].rank;
    }
    return "player";
  }

  function canRunCommand(cmd, uidOrName, opts) {
    var cleanCmd = String(cmd || "").trim().toLowerCase();
    var rank = getUserRank(uidOrName, opts);
    if (rank === "developer") return true;
    var def = RANK_DEFS[rank] || RANK_DEFS.player;
    return def.commands.indexOf(cleanCmd) >= 0;
  }

  function appointRank(rankInput, targetInput, opts) {
    var options = opts || {};
    if (!isDeveloper(options)) {
      var deny = "ไม่อนุญาต: มีเพียงผู้พัฒนาสูงสุด (Developer) เท่านั้นที่แต่งตั้งทีมงานได้ครับ";
      pushAudit("denied_appoint", String(targetInput || "-"), "พยายามแต่งตั้ง " + String(rankInput || "") + " โดยไม่มีสิทธิ์", options.customReq);
      announce(deny, "assertive");
      return { ok: false, message: deny };
    }
    var rank = normalizeRankName(rankInput);
    if (VALID_APPOINTABLE.indexOf(rank) < 0) {
      var badRank = "ระบุตำแหน่งไม่ถูกต้องครับ รองรับเฉพาะ Master, Admin, Builder และ Moderator เท่านั้น";
      announce(badRank, "assertive");
      return { ok: false, message: badRank };
    }
    var check = sanitizeTargetKey(targetInput);
    if (!check.ok) {
      announce(check.error, "assertive");
      return { ok: false, message: check.error };
    }
    var existingKey = findEntryKey(check.key);
    var storageKey = existingKey || check.key;
    var record = {
      target: check.key,
      rank: rank,
      appointedBy: SUPER_ADMIN_UID,
      ts: Date.now()
    };
    staffMap[storageKey] = record;
    saveLocalCache();
    fbWrite("PUT", "staff_roles/" + encodeURIComponent(storageKey), record, options.customReq).catch(function () { return null; });
    pushAudit("appoint_" + rank, storageKey, "แต่งตั้งเป็น " + RANK_DEFS[rank].labelTh, options.customReq);
    var bcAppoint = "[ประกาศความโปร่งใส] " + DEVELOPER_DISPLAY_NAME + " ได้แต่งตั้ง " + check.key + " ขึ้นดำรงตำแหน่ง " + RANK_DEFS[rank].labelTh + " แล้ว";
    broadcastTransparency("appoint", bcAppoint, options.customReq);
    var msg = "แต่งตั้ง " + check.key + " เป็นตำแหน่ง " + RANK_DEFS[rank].labelTh + " เรียบร้อยแล้วครับ";
    announce(msg, "assertive");
    renderStaffPanel();
    return { ok: true, rank: rank, target: check.key, message: msg };
  }

  function revokeRank(expectedRankInput, targetInput, opts) {
    var options = opts || {};
    if (!isDeveloper(options)) {
      var deny = "ไม่อนุญาต: มีเพียงผู้พัฒนาสูงสุด (Developer) เท่านั้นที่ปลดตำแหน่งทีมงานได้ครับ";
      pushAudit("denied_revoke", String(targetInput || "-"), "พยายามปลดตำแหน่งโดยไม่มีสิทธิ์", options.customReq);
      announce(deny, "assertive");
      return { ok: false, message: deny };
    }
    var check = sanitizeTargetKey(targetInput);
    if (!check.ok) {
      announce(check.error, "assertive");
      return { ok: false, message: check.error };
    }
    var foundKey = findEntryKey(check.key);
    if (!foundKey || !staffMap[foundKey]) {
      var notFound = "ไม่พบรายชื่อ " + check.key + " ในทำเนียบทีมงานปัจจุบันครับ";
      announce(notFound, "polite");
      return { ok: false, message: notFound };
    }
    var currentRank = staffMap[foundKey].rank;
    var expectedRank = expectedRankInput ? normalizeRankName(expectedRankInput) : "";
    if (expectedRank && expectedRank !== currentRank) {
      var mismatch = check.key + " ปัจจุบันถือตำแหน่ง " + RANK_DEFS[currentRank].labelTh + " ไม่ใช่ " + (RANK_DEFS[expectedRank] ? RANK_DEFS[expectedRank].labelTh : expectedRank) + " กรุณาใช้คำสั่ง /" + currentRank + "kill " + check.key + " ครับ";
      announce(mismatch, "assertive");
      return { ok: false, message: mismatch };
    }
    delete staffMap[foundKey];
    saveLocalCache();
    fbWrite("DELETE", "staff_roles/" + encodeURIComponent(foundKey), undefined, options.customReq).catch(function () { return null; });
    pushAudit("revoke_" + currentRank, foundKey, "ปลดออกจากตำแหน่ง " + RANK_DEFS[currentRank].labelTh + " กลับเป็นผู้เล่นทั่วไป", options.customReq);
    var bcRevoke = "[ประกาศความโปร่งใส] " + DEVELOPER_DISPLAY_NAME + " ได้ปลด " + foundKey + " ออกจากตำแหน่ง " + RANK_DEFS[currentRank].labelTh + " กลับเป็นผู้เล่นทั่วไปแล้ว";
    broadcastTransparency("revoke", bcRevoke, options.customReq);
    var msg = "ปลด " + foundKey + " ออกจากตำแหน่ง " + RANK_DEFS[currentRank].labelTh + " กลับเป็นผู้เล่นทั่วไปเรียบร้อยแล้วครับ";
    announce(msg, "assertive");
    renderStaffPanel();
    return { ok: true, previousRank: currentRank, target: foundKey, message: msg };
  }

  function revokeAllStaff(opts) {
    var options = opts || {};
    if (!isDeveloper(options)) {
      var deny = "ไม่อนุญาต: มีเพียงผู้พัฒนาสูงสุด (Developer) เท่านั้นที่สั่งปลดทีมงานทั้งหมดได้ครับ";
      announce(deny, "assertive");
      return { ok: false, message: deny };
    }
    var count = Object.keys(staffMap).length;
    staffMap = {};
    saveLocalCache();
    fbWrite("DELETE", "staff_roles", undefined, options.customReq).catch(function () { return null; });
    pushAudit("revoke_all_staff", "ALL", "ปลดทีมงานทั้งหมดฉุกเฉินจำนวน " + count + " คน", options.customReq);
    if (count > 0) {
      var bcAll = "[ประกาศความโปร่งใส] " + DEVELOPER_DISPLAY_NAME + " ได้ปลดตำแหน่งทีมงานทั้งหมด (" + count + " คน) กลับเป็นผู้เล่นทั่วไปแล้ว";
      broadcastTransparency("revoke_all", bcAll, options.customReq);
    }
    var msg = count > 0
      ? ("ปลดทีมงานทั้งหมดจำนวน " + count + " คนเรียบร้อยแล้ว ขณะนี้มีเพียงผู้พัฒนาสูงสุดคนเดียวที่ถือสิทธิ์ครับ")
      : "ขณะนี้ไม่มีทีมงานที่ถูกแต่งตั้งอยู่แล้ว มีเพียงผู้พัฒนาสูงสุดคนเดียวครับ";
    announce(msg, "assertive");
    renderStaffPanel();
    return { ok: true, revokedCount: count, message: msg };
  }

  function listStaff() {
    var keys = Object.keys(staffMap);
    var rows = keys.map(function (k) {
      var r = staffMap[k];
      return {
        target: r.target || k,
        rank: r.rank,
        labelTh: (RANK_DEFS[r.rank] && RANK_DEFS[r.rank].labelTh) || r.rank,
        level: (RANK_DEFS[r.rank] && RANK_DEFS[r.rank].level) || 0,
        ts: r.ts || 0
      };
    });
    rows.sort(function (a, b) { return b.level - a.level; });
    return rows;
  }

  function buildRankHelpText() {
    return "ระบบตำแหน่งทีมงาน 5 แรงค์ (เฉพาะผู้พัฒนาสูงสุดเท่านั้นที่แต่งตั้งหรือปลดได้): " +
      "1. Developer ผู้พัฒนาสูงสุด คุมระบบทั้งหมดและแต่งตั้งปลดตำแหน่ง " +
      "2. Master ใช้คำสั่ง /newmaster ชื่อ เพื่อแต่งตั้ง และ /masterkill ชื่อ เพื่อปลด (สิทธิ์: announce, kick, ban, unban, mute, unmute, spawnboss, expmult, inspect, status, freeze, unfreeze) " +
      "3. Admin ใช้คำสั่ง /newadmin ชื่อ และ /adminkill ชื่อ (สิทธิ์: announce, kick, ban, unban, mute, unmute, inspect, status) " +
      "4. Builder ใช้คำสั่ง /newbuilder ชื่อ และ /builderkill ชื่อ (สิทธิ์: tp, spawnboss, give, inspect, status) " +
      "5. Moderator ใช้คำสั่ง /newmoderator ชื่อ และ /moderatorkill ชื่อ (สิทธิ์: mute, unmute, kick, inspect) " +
      "คำสั่งเสริม: /stafflist ดูรายชื่อทีมงาน, /myrank ดูตำแหน่งตัวเอง, /revokeallstaff ปลดทีมงานทั้งหมดทันที";
  }

  function handleSlashCommand(rawInput, opts) {
    var text = String(rawInput || "").trim();
    if (!text || text.charAt(0) !== "/") return null;
    var parts = text.slice(1).trim().split(/\s+/);
    var cmd = String(parts[0] || "").toLowerCase();
    var rest = parts.slice(1);

    // 1. Joined appoint commands: /newmaster, /newadmin, /newbuilder, /newmoderator, /newmod
    if (cmd === "newmaster" || cmd === "newadmin" || cmd === "newbuilder" || cmd === "newmoderator" || cmd === "newmod") {
      var rk = cmd === "newmod" ? "moderator" : cmd.slice(3);
      var target = rest.join(" ").trim();
      if (!target) return { ok: false, message: "วิธีใช้: /" + cmd + " ชื่อหรือรหัสผู้เล่น" };
      return appointRank(rk, target, opts);
    }

    // 2. Spaced appoint commands: /new master <target>, /new admin <target>, ...
    if (cmd === "new" && rest.length >= 1) {
      var rkSpaced = normalizeRankName(rest[0]);
      if (VALID_APPOINTABLE.indexOf(rkSpaced) >= 0) {
        var targetSpaced = rest.slice(1).join(" ").trim();
        if (!targetSpaced) return { ok: false, message: "วิธีใช้: /new " + rkSpaced + " ชื่อหรือรหัสผู้เล่น" };
        return appointRank(rkSpaced, targetSpaced, opts);
      }
    }

    // 3. Joined kill/revoke commands: /masterkill, /adminkill, /builderkill, /moderatorkill, /modkill
    if (cmd === "masterkill" || cmd === "adminkill" || cmd === "builderkill" || cmd === "moderatorkill" || cmd === "modkill") {
      var rkKill = cmd === "modkill" ? "moderator" : cmd.slice(0, cmd.length - 4);
      var targetKill = rest.join(" ").trim();
      if (!targetKill) return { ok: false, message: "วิธีใช้: /" + cmd + " ชื่อหรือรหัสผู้เล่น" };
      return revokeRank(rkKill, targetKill, opts);
    }

    // 4. Spaced kill/revoke commands: /master kill <target>, /admin kill <target>, ...
    if ((cmd === "master" || cmd === "admin" || cmd === "builder" || cmd === "moderator" || cmd === "mod") && rest[0] && rest[0].toLowerCase() === "kill") {
      var rkSpacedKill = cmd === "mod" ? "moderator" : cmd;
      var targetSpacedKill = rest.slice(1).join(" ").trim();
      if (!targetSpacedKill) return { ok: false, message: "วิธีใช้: /" + cmd + " kill ชื่อหรือรหัสผู้เล่น" };
      return revokeRank(rkSpacedKill, targetSpacedKill, opts);
    }

    // 5. Emergency revoke all staff
    if (cmd === "revokeallstaff" || cmd === "staffkillall") {
      return revokeAllStaff(opts);
    }

    // 6. Info commands
    if (cmd === "stafflist" || cmd === "ranks" || cmd === "admins" || cmd === "checkstaff") {
      var rows = listStaff();
      var listMsg = rows.length === 0
        ? ("ทำเนียบทีมงาน 5 แรงค์: ผู้พัฒนาสูงสุดคือ " + DEVELOPER_DISPLAY_NAME + " | ขณะนี้ยังไม่มีการแต่งตั้ง Master, Admin, Builder หรือ Moderator เพิ่มเติมครับ")
        : ("ทำเนียบทีมงาน 5 แรงค์: ผู้พัฒนาสูงสุดคือ " + DEVELOPER_DISPLAY_NAME + " | ทีมงานที่แต่งตั้ง " + rows.length + " คน: " + rows.map(function (r) { return r.target + " (" + r.labelTh + ")"; }).join(", "));
      announce(listMsg, "polite");
      return { ok: true, developer: DEVELOPER_DISPLAY_NAME, staff: rows, message: listMsg };
    }
    if (cmd === "stafflog") {
      var logMsg = publicLog.length === 0
        ? "ยังไม่มีประวัติการแต่งตั้งหรือปลดตำแหน่งทีมงานในบันทึกความโปร่งใสครับ"
        : ("ประวัติแต่งตั้งและปลดตำแหน่งล่าสุด (" + publicLog.length + " รายการ): " + publicLog.slice(0, 5).map(function (x) { return x.text; }).join(" | "));
      announce(logMsg, "polite");
      return { ok: true, log: publicLog.slice(0, 10), message: logMsg };
    }

    if (cmd === "myrank") {
      var myRank = getUserRank("", opts);
      var def = RANK_DEFS[myRank] || RANK_DEFS.player;
      var myMsg = "ตำแหน่งปัจจุบันของคุณคือ " + def.labelTh;
      announce(myMsg, "polite");
      return { ok: true, rank: myRank, message: myMsg };
    }

    if (cmd === "rankhelp" || cmd === "staffhelp") {
      var helpMsg = buildRankHelpText();
      announce(helpMsg, "polite");
      return { ok: true, message: helpMsg };
    }

    return null;
  }

  function renderStaffPanel() {
    if (typeof document === "undefined") return;
    var listEl = document.getElementById("admin-staff-list");
    if (!listEl) return;
    listEl.innerHTML = "";
    var rows = listStaff();
    if (!rows.length) {
      var liEmpty = document.createElement("li");
      liEmpty.textContent = "ยังไม่มีการแต่งตั้งทีมงานใดๆ (ปลอดภัยสูงสุด: มีเพียงผู้พัฒนาสูงสุดคนเดียวที่ถือสิทธิ์)";
      listEl.appendChild(liEmpty);
      return;
    }
    rows.forEach(function (r) {
      var li = document.createElement("li");
      li.style.marginBottom = "6px";
      var span = document.createElement("span");
      span.textContent = r.target + " - ตำแหน่ง: " + r.labelTh + " ";
      li.appendChild(span);

      var btnRevoke = document.createElement("button");
      btnRevoke.type = "button";
      btnRevoke.className = "btn";
      btnRevoke.style.marginLeft = "8px";
      btnRevoke.textContent = "ปลดตำแหน่ง (" + r.target + ")";
      btnRevoke.addEventListener("click", function () {
        var res = revokeRank(r.rank, r.target);
        var st = document.getElementById("admin-staff-status");
        if (st) st.textContent = res.message;
      });
      li.appendChild(btnRevoke);
      listEl.appendChild(li);
    });
  }

  function bindAdminMenuUI() {
    if (typeof document === "undefined") return;
    var inputTarget = document.getElementById("admin-staff-target-input");
    var selectRank = document.getElementById("admin-staff-rank-select");
    var btnAppoint = document.getElementById("btn-admin-staff-appoint");
    var btnRevoke = document.getElementById("btn-admin-staff-revoke");
    var btnRefresh = document.getElementById("btn-admin-staff-refresh");
    var btnRevokeAll = document.getElementById("btn-admin-staff-revoke-all");
    var statusEl = document.getElementById("admin-staff-status");

    function setStatus(msg) {
      if (statusEl) statusEl.textContent = msg;
    }

    if (btnAppoint) {
      btnAppoint.addEventListener("click", function () {
        var target = inputTarget ? inputTarget.value.trim() : "";
        var rank = selectRank ? selectRank.value : "moderator";
        var res = appointRank(rank, target);
        setStatus(res.message);
        if (res.ok && inputTarget) inputTarget.value = "";
      });
    }

    if (btnRevoke) {
      btnRevoke.addEventListener("click", function () {
        var target = inputTarget ? inputTarget.value.trim() : "";
        var rank = selectRank ? selectRank.value : "";
        var res = revokeRank(rank, target);
        setStatus(res.message);
        if (res.ok && inputTarget) inputTarget.value = "";
      });
    }

    if (btnRefresh) {
      btnRefresh.addEventListener("click", function () {
        setStatus("กำลังดึงรายชื่อทีมงานล่าสุดจากเซิร์ฟเวอร์...");
        syncFromCloud().then(function () {
          var count = Object.keys(staffMap).length;
          var msg = "อัปเดตรายชื่อทีมงานแล้ว ปัจจุบันมีทีมงาน " + count + " คน";
          setStatus(msg);
          announce(msg, "polite");
        });
      });
    }

    if (btnRevokeAll) {
      btnRevokeAll.addEventListener("click", function () {
        if (!emergencyConfirmPending) {
          emergencyConfirmPending = true;
          var warn = "ยืนยันอีกครั้ง: กดปุ่มปลดทีมงานทั้งหมดซ้ำภายใน 8 วินาทีเพื่อปลดทุกคนทันที";
          setStatus(warn);
          announce(warn, "assertive");
          if (emergencyConfirmTimer) clearTimeout(emergencyConfirmTimer);
          emergencyConfirmTimer = setTimeout(function () {
            emergencyConfirmPending = false;
          }, 8000);
          return;
        }
        emergencyConfirmPending = false;
        if (emergencyConfirmTimer) clearTimeout(emergencyConfirmTimer);
        var res = revokeAllStaff();
        setStatus(res.message);
      });
    }

    renderStaffPanel();
  }

  loadLocalCache();

  var api = {
    VERSION: VERSION,
    SUPER_ADMIN_UID: SUPER_ADMIN_UID,
    RANK_DEFS: RANK_DEFS,
    VALID_APPOINTABLE: VALID_APPOINTABLE,
    isDeveloper: isDeveloper,
    getUserRank: getUserRank,
    canRunCommand: canRunCommand,
    appointRank: appointRank,
    revokeRank: revokeRank,
    revokeAllStaff: revokeAllStaff,
    listStaff: listStaff,
    handleSlashCommand: handleSlashCommand,
    syncFromCloud: syncFromCloud,
    buildRankHelpText: buildRankHelpText,
    renderStaffPanel: renderStaffPanel,
    getAuditLog: function () { return localAudit.slice(); },
    getPublicLog: function () { return publicLog.slice(); },
    openPublicDirectoryModal: function () {
      if (typeof document === "undefined") return;
      var modal = document.getElementById("th-staff-public-modal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "th-staff-public-modal";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.setAttribute("aria-labelledby", "th-staff-pub-title");
        modal.style.cssText = "position:fixed;inset:0;z-index:100046;background:rgba(0,0,0,0.88);overflow-y:auto;padding:16px;";
        modal.addEventListener("keydown", function (ev) {
          if (ev && ev.key === "Escape") {
            ev.preventDefault();
            ev.stopPropagation();
            modal.hidden = true;
            modal.style.display = "none";
            if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.release === "function") {
              root.ThaiHistoryModalInert.release(modal);
            }
            if (root) root.__thEscConsumedAt = Date.now();
            announce("ปิดทำเนียบทีมงานแล้วครับ", "polite");
          }
        });
        document.body.appendChild(modal);
      }
      var rows = listStaff();
      function escHtml(s) {
        return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
      }
      var staffItems = rows.length === 0
        ? "<li>ยังไม่มีการแต่งตั้ง Master, Admin, Builder หรือ Moderator เพิ่มเติม</li>"
        : rows.map(function (r) { return "<li><strong>" + escHtml(r.target) + "</strong> - ตำแหน่ง: " + escHtml(r.labelTh) + "</li>"; }).join("");
      var logItems = publicLog.length === 0
        ? "<li>ยังไม่มีประวัติการแต่งตั้งหรือปลดตำแหน่ง</li>"
        : publicLog.slice(0, 10).map(function (l) { return "<li>" + escHtml(l.text) + "</li>"; }).join("");
      modal.innerHTML =
        '<div style="max-width:760px;margin:0 auto;padding:16px;background:#151821;color:#fff;border:2px solid #f2c14e;border-radius:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '<h2 id="th-staff-pub-title" tabindex="-1" style="margin:0;color:#f2c14e;">ทำเนียบทีมงาน 5 แรงค์ (ตรวจสอบความโปร่งใสได้ทุกคน)</h2>' +
        '<button type="button" id="btn-close-staff-pub" class="btn" style="background:#7f1d1d;color:#fff;">ปิดหน้าต่าง (Esc)</button>' +
        "</div>" +
        "<p style='margin-top:10px;'><strong>ผู้พัฒนาสูงสุด (Developer):</strong> " + DEVELOPER_DISPLAY_NAME + "</p>" +
        "<h3>รายชื่อทีมงานที่ได้รับแต่งตั้งในปัจจุบัน (" + rows.length + " คน)</h3>" +
        "<ul>" + staffItems + "</ul>" +
        "<h3>ประวัติประกาศแต่งตั้งและปลดตำแหน่งล่าสุด</h3>" +
        "<ul>" + logItems + "</ul>" +
        "</div>";
      modal.hidden = false;
      modal.style.display = "block";
      if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.acquire === "function") {
        root.ThaiHistoryModalInert.acquire(modal);
      }
      var btnC = modal.querySelector("#btn-close-staff-pub");
      if (btnC) btnC.addEventListener("click", function () {
        modal.hidden = true;
        modal.style.display = "none";
        if (root && root.ThaiHistoryModalInert && typeof root.ThaiHistoryModalInert.release === "function") {
          root.ThaiHistoryModalInert.release(modal);
        }
        if (root) root.__thEscConsumedAt = Date.now();
        announce("ปิดทำเนียบทีมงานแล้วครับ", "polite");
      });
      var h = modal.querySelector("#th-staff-pub-title");
      if (h && h.focus) h.focus();
      announce("เปิดทำเนียบทีมงาน 5 แรงค์แล้ว ผู้พัฒนาสูงสุดคือ " + DEVELOPER_DISPLAY_NAME + " ปัจจุบันมีทีมงานที่แต่งตั้ง " + rows.length + " คน", "polite");
    }
  };

  if (root) root.ThaiHistoryStaffRanks = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindAdminMenuUI);
    } else {
      bindAdminMenuUI();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
