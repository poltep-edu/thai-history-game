/* THAI HISTORY – LIFE THROUGH TIME (v17.2.0 Real-Time Online Village & Presence System)
 * Blind-First Live Community Engine running 100% on FREE Firebase RTDB (Spark Plan)
 * Zero Firebase Rules Changes Required: Uses existing /presence, /free_table, /community_stats (Rules v14.11)
 * Features: Live Join/Leave Alerts (Sound + Screen Reader), Online Friends Roster + Activity,
 *           1-Tap Cheer/Gift, Real-Time Village Square Chat + 6 Quick Phrases, Community Co-op Goal
 * Shortcuts: Alt+L (Read Online Friends Now), Alt+V (Open Village Square)
 */
(function () {
  "use strict";

  var VILLAGE_VERSION = "17.2.0";
  var PREF_KEY = "th_village_social_prefs_v14_19";
  var ONLINE_TIMEOUT_MS = 65000;
  var HEARTBEAT_MS = 15000;
  var POLL_ACTIVE_MS = 12000;
  var POLL_BG_MS = 20000;

  var QUICK_PHRASES = [
    { id: "hello", label: "ทักทายทุกคน", text: "สวัสดีทุกคนครับ มาเล่นด้วยกันนะ!" },
    { id: "invite", label: "ชวนตั้งห้องทีม", text: "มีใครว่างไหมครับ มาตั้งห้องกลุ่มเล่นเป็นทีมด้วยกันหน่อย" },
    { id: "welcome", label: "ต้อนรับเพื่อนใหม่", text: "ยินดีต้อนรับเพื่อนใหม่ทุกคนเข้าสู่เกมครับ มีอะไรถามได้เลยนะ" },
    { id: "cheer_all", label: "ส่งกำลังใจทั้งห้อง", text: "สู้ ๆ นะทุกคน ขอให้ชนะศึกและได้ปลาตัวใหญ่กันถ้วนหน้า!" },
    { id: "boss_call", label: "ชวนตีบอสลับ", text: "กำลังจะไปลุยบอสลับและสงคราม 14 สมรภูมิ ใครพร้อมลุยบ้าง!" },
    { id: "bye", label: "บอกลาเพื่อน", text: "ขอตัวไปพักก่อนนะครับทุกคน ไว้เจอกันใหม่ในเกมนะ!" }
  ];

  var SCREEN_ACTIVITY_MAP = {
    "screen-village-square": "กำลังนั่งคุยที่ลานหมู่บ้านออนไลน์",
    "screen-online-world": "กำลังลุยบอสโลก ตลาดกลาง และดวลสดออนไลน์",
    "screen-online-hub": "กำลังอยู่ในห้องกลุ่มออนไลน์",
    "screen-war-strategy": "กำลังบัญชาการรบในสงคราม 14 สมรภูมิ",
    "screen-bot-arena": "กำลังดวลอาวุธกับบอท AI",
    "screen-armory-hub": "กำลังตีอาวุธและท้าดวลบอสลับ",
    "screen-farming-sim": "กำลังทำไร่นาสมจริง",
    "screen-homestead-life": "กำลังดูแลเรือนไทย ตกปลา และทำครัวไทย",
    "screen-smart-ai": "กำลังปรึกษาขุนปัญญา AI",
    "screen-story": "กำลังผจญภัยในเนื้อเรื่องประวัติศาสตร์",
    "screen-start": "กำลังอยู่ที่หน้าหลัก"
  };

  var prefs = {
    announceJoinLeave: true,
    announceChat: true,
    soundEnabled: true
  };

  var state = {
    started: false,
    sessionJoinedAt: Date.now(),
    myUid: "",
    baselineReady: false,
    chatBaselineReady: false,
    onlineMap: {},
    presenceLog: [],
    lastChatIds: {},
    latestMessages: [],
    coopPoints: 0,
    lastPollAt: 0,
    heartbeatTimer: null,
    pollTimer: null,
    isVillageOpen: false
  };

  function getEl(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatThaiTime(ts) {
    try {
      var d = new Date(Number(ts) || Date.now());
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      return hh + ":" + mm + " น.";
    } catch (_) {
      return "";
    }
  }

  function loadPrefs() {
    try {
      var raw = localStorage.getItem(PREF_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (typeof parsed.announceJoinLeave === "boolean") prefs.announceJoinLeave = parsed.announceJoinLeave;
          if (typeof parsed.announceChat === "boolean") prefs.announceChat = parsed.announceChat;
          if (typeof parsed.soundEnabled === "boolean") prefs.soundEnabled = parsed.soundEnabled;
        }
      }
    } catch (_) {}
  }

  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (_) {}
  }

  function announce(msg, priority) {
    if (!msg) return;
    if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
      window.ThaiHistoryAnnouncer.announce(String(msg), priority || "polite");
      return;
    }
    if (typeof window !== "undefined" && typeof window.announce === "function") {
      window.announce(String(msg), priority || "polite");
    }
  }

  function playSfx(methodName) {
    if (!prefs.soundEnabled) return;
    if (typeof window !== "undefined" && window.ThaiHistoryCombatSFX && typeof window.ThaiHistoryCombatSFX[methodName] === "function") {
      try { window.ThaiHistoryCombatSFX[methodName](); } catch (_) {}
    }
  }

  function getOnlineCore() {
    return (typeof window !== "undefined" && window.ThaiHistoryOnline) ? window.ThaiHistoryOnline : null;
  }

  function isOnlineReady() {
    return !!getOnlineCore();
  }

  function getMyAlias() {
    var core = getOnlineCore();
    if (core && typeof core.getPlayerAlias === "function") {
      return core.getPlayerAlias();
    }
    try { return localStorage.getItem("th_online_alias_v1") || "นักเดินทางนิรนาม"; } catch (_) { return "นักเดินทางนิรนาม"; }
  }

  function getCurrentActivity() {
    if (typeof document === "undefined") return "กำลังเล่นเกม";
    var visible = document.querySelector("section.screen:not(.hidden)");
    if (visible && visible.id && SCREEN_ACTIVITY_MAP[visible.id]) {
      return SCREEN_ACTIVITY_MAP[visible.id];
    }
    return "กำลังอยู่ที่หน้าหลัก";
  }

  function pushPresenceLog(type, alias, ts, detail) {
    state.presenceLog.unshift({
      type: type,
      alias: alias || "เพื่อนนักเดินทาง",
      ts: ts || Date.now(),
      timeStr: formatThaiTime(ts || Date.now()),
      detail: detail || ""
    });
    if (state.presenceLog.length > 20) {
      state.presenceLog.length = 20;
    }
  }

  // Pure diff helper (also unit-testable in Node)
  function computePresenceDiff(prevMap, rawData, nowMs, selfUid) {
    var now = Number(nowMs) || Date.now();
    var nextMap = {};
    var joined = [];
    var left = [];
    var data = (rawData && typeof rawData === "object") ? rawData : {};

    Object.keys(data).forEach(function (uid) {
      var entry = data[uid];
      if (!entry || typeof entry !== "object") return;
      var ts = Number(entry.ts) || 0;
      var status = String(entry.status || "online");
      var isFresh = (now - ts) < ONLINE_TIMEOUT_MS;
      if (status !== "offline" && isFresh) {
        nextMap[uid] = {
          uid: uid,
          alias: String(entry.alias || "นักเดินทางนิรนาม").slice(0, 40),
          ts: ts,
          activity: String(entry.activity || "กำลังเล่นเกม").slice(0, 60),
          joinedAt: Number(entry.joinedAt) || ts
        };
      }
    });

    Object.keys(nextMap).forEach(function (uid) {
      if (uid === selfUid) return;
      if (!prevMap[uid]) {
        joined.push(nextMap[uid]);
      }
    });

    Object.keys(prevMap).forEach(function (uid) {
      if (uid === selfUid) return;
      if (!nextMap[uid]) {
        left.push(prevMap[uid]);
      }
    });

    return { nextMap: nextMap, joined: joined, left: left };
  }

  function sendHeartbeat(forceOffline) {
    var core = getOnlineCore();
    if (!core || typeof core.ensureAnonAuth !== "function" || typeof core.fbPut !== "function") {
      return Promise.resolve(false);
    }
    if (!forceOffline && !isOnlineReady()) {
      return Promise.resolve(false);
    }
    return core.ensureAnonAuth().then(function (sess) {
      if (!sess || !sess.localId) return false;
      state.myUid = sess.localId;
      var alias = getMyAlias();
      var payload = forceOffline
        ? {
            alias: alias,
            ts: Date.now(),
            status: "offline",
            activity: "ออกจากเกมแล้ว",
            leftAt: Date.now()
          }
        : {
            alias: alias,
            ts: Date.now(),
            status: "online",
            activity: getCurrentActivity(),
            joinedAt: state.sessionJoinedAt
          };
      return core.fbPut("presence/" + sess.localId, payload).then(function () { return true; }).catch(function () { return false; });
    }).catch(function () { return false; });
  }

  function sendKeepaliveOfflineBeacon() {
    var core = getOnlineCore();
    if (!core || !state.myUid || typeof fetch !== "function") return;
    try {
      var raw = localStorage.getItem("th_fb_anon_session_v12_5");
      if (!raw) return;
      var sess = JSON.parse(raw);
      if (!sess || !sess.idToken || !sess.localId) return;
      var fbBase = (typeof core.getFbBase === "function")
        ? core.getFbBase()
        : "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
      var url = fbBase + "/presence/" + encodeURIComponent(sess.localId) + ".json?auth=" + encodeURIComponent(sess.idToken);
      var body = JSON.stringify({
        alias: getMyAlias(),
        ts: Date.now(),
        status: "offline",
        activity: "ออกจากเกมแล้ว",
        leftAt: Date.now()
      });
      fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: body,
        keepalive: true
      }).catch(function () {});
    } catch (_) {}
  }

  function getOnlineListSorted() {
    var list = Object.keys(state.onlineMap).map(function (uid) { return state.onlineMap[uid]; });
    list.sort(function (a, b) {
      if (a.uid === state.myUid) return -1;
      if (b.uid === state.myUid) return 1;
      return (b.ts || 0) - (a.ts || 0);
    });
    return list;
  }

  function renderMainSocialStrip() {
    var lineEl = getEl("hub-live-social-text");
    if (!lineEl) return;

    var list = getOnlineListSorted();
    var count = list.length;
    if (count === 0) {
      lineEl.textContent = "สังคมออนไลน์: กำลังเชื่อมต่อรายชื่อเพื่อนในหมู่บ้าน...";
    } else if (count === 1 && list[0].uid === state.myUid) {
      lineEl.textContent = "ออนไลน์ตอนนี้ 1 คน: " + list[0].alias + " (คุณ) พร้อมรอต้อนรับเพื่อนเข้ามาคุยที่ลานหมู่บ้าน";
    } else {
      var names = list.slice(0, 4).map(function (p) {
        return p.alias + (p.uid === state.myUid ? " (คุณ)" : "");
      }).join(", ");
      var more = count > 4 ? " และอีก " + (count - 4) + " คน" : "";
      lineEl.textContent = "ออนไลน์ตอนนี้ " + count + " คน: " + names + more;
    }
  }

  var BLOCKED_STORAGE_KEY = "th_blocked_chat_uids_v1";

  function loadBlockedMap() {
    try {
      var raw = localStorage.getItem(BLOCKED_STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (_) { return {}; }
  }

  function saveBlockedMap(map) {
    try { localStorage.setItem(BLOCKED_STORAGE_KEY, JSON.stringify(map || {})); } catch (_) {}
  }

  function isSenderBlocked(uid, alias) {
    var m = loadBlockedMap();
    return !!((uid && m["u:" + uid]) || (alias && m["a:" + alias]));
  }

  function blockSender(uid, alias) {
    var m = loadBlockedMap();
    if (uid) m["u:" + uid] = true;
    if (alias) m["a:" + alias] = true;
    saveBlockedMap(m);
    state.lastChatRenderSig = "";
    state.latestMessages = state.latestMessages.filter(function (msg) { return !isSenderBlocked(msg.uid, msg.alias); });
    renderVillageScreen();
    announce("ซ่อนและบล็อกข้อความจาก " + (alias || "ผู้เล่นนี้") + " เรียบร้อยแล้ว ข้อความจะไม่กลับมาแสดงอีกแม้รีเฟรชหน้าครับ", "assertive");
  }

  function reportVillageMessage(msgId, alias, text) {
    var core = getOnlineCore();
    if (!core || typeof core.fbPost !== "function") {
      announce("ไม่สามารถส่งรายงานได้ในขณะนี้ครับ", "assertive");
      return;
    }
    core.fbPost("moderation_reports", {
      roomCode: "free_table",
      reportedSender: String(alias || "นักเดินทาง").slice(0, 40),
      reportedText: String(text || "").slice(0, 280),
      reporter: getMyAlias().slice(0, 40),
      ts: Date.now()
    }).then(function () {
      announce("ส่งรายงานข้อความของ " + (alias || "ผู้เล่นนี้") + " ให้ผู้ดูแลระบบตรวจสอบแล้วครับ", "assertive");
    }).catch(function () {
      announce("ส่งรายงานไม่สำเร็จในขณะนี้ คุณสามารถกดปุ่มบล็อกเพื่อซ่อนข้อความบนเครื่องได้ทันทีครับ", "assertive");
    });
  }

  function renderVillageScreen() {
    renderMainSocialStrip();

    var summaryEl = getEl("village-status-summary");
    var rosterEl = getEl("village-online-roster");
    var logEl = getEl("village-presence-log");
    var chatEl = getEl("village-chat-list");
    var coopEl = getEl("village-coop-status");
    var btnPresAlert = getEl("btn-village-toggle-presence-alert");
    var btnChatAlert = getEl("btn-village-toggle-chat-alert");

    if (btnPresAlert) {
      btnPresAlert.setAttribute("aria-pressed", prefs.announceJoinLeave ? "true" : "false");
      btnPresAlert.textContent = prefs.announceJoinLeave
        ? "แจ้งเตือนเพื่อนเข้า-ออกเกม: เปิดอยู่"
        : "แจ้งเตือนเพื่อนเข้า-ออกเกม: ปิดอยู่";
    }
    if (btnChatAlert) {
      btnChatAlert.setAttribute("aria-pressed", prefs.announceChat ? "true" : "false");
      btnChatAlert.textContent = prefs.announceChat
        ? "แจ้งเตือนข้อความแชตใหม่: เปิดอยู่"
        : "แจ้งเตือนข้อความแชตใหม่: ปิดอยู่";
    }

    var list = getOnlineListSorted();
    if (summaryEl) {
      if (!isOnlineReady()) {
        summaryEl.textContent = "กำลังเชื่อมต่อเซิร์ฟเวอร์ลานหมู่บ้านออนไลน์ครับ";
      } else {
        summaryEl.textContent = "ชื่อของคุณ: " + getMyAlias() + " | ออนไลน์พร้อมกันตอนนี้: " + list.length + " คน | อัปเดตอัตโนมัติ (เซิร์ฟเวอร์ฟรี Firebase Spark)";
      }
    }

    if (rosterEl) {
      if (!isOnlineReady()) {
        rosterEl.innerHTML = "<li>ยังไม่ได้เชื่อมต่อออนไลน์</li>";
      } else if (list.length === 0) {
        rosterEl.innerHTML = "<li>กำลังโหลดรายชื่อเพื่อนที่ออนไลน์...</li>";
      } else {
        rosterEl.innerHTML = list.map(function (p) {
          var isMe = p.uid === state.myUid;
          var label = escapeHtml(p.alias) + (isMe ? " (คุณ)" : "") + " - " + escapeHtml(p.activity);
          if (isMe) {
            return "<li><strong>" + label + "</strong></li>";
          }
          return "<li><span>" + label + " </span>" +
            "<button type=\"button\" class=\"btn btn-village-cheer\" data-cheer-alias=\"" + escapeHtml(p.alias) + "\">ส่งกำลังใจให้ " + escapeHtml(p.alias) + "</button></li>";
        }).join("");
      }
    }

    if (logEl) {
      if (state.presenceLog.length === 0) {
        logEl.innerHTML = "<li>ยังไม่มีประวัติเพื่อนเข้าหรือออกจากเกมในรอบนี้ เมื่อมีเพื่อนเข้าหรือออก ระบบจะบันทึกเวลาและแจ้งเตือนทันที</li>";
      } else {
        logEl.innerHTML = state.presenceLog.slice(0, 15).map(function (item) {
          var verb = item.type === "join" ? "เข้าสู่เกม" : "ออกจากเกม";
          return "<li>" + escapeHtml(item.timeStr) + " " + escapeHtml(item.alias) + " " + verb + "</li>";
        }).join("");
      }
    }

    if (chatEl) {
      var visibleMsgs = state.latestMessages.filter(function (m) { return !isSenderBlocked(m.uid, m.alias); }).slice(0, 20);
      var sig = (!isOnlineReady() ? "OFF" : (visibleMsgs.length === 0 ? "EMPTY" : visibleMsgs.map(function (m) { return m.id + ":" + m.ts; }).join("|")));
      if (sig !== state.lastChatRenderSig) {
        state.lastChatRenderSig = sig;
        if (!isOnlineReady()) {
          chatEl.innerHTML = "<li>กำลังรอสัญญาณอินเทอร์เน็ตเพื่อโหลดแชตลานหมู่บ้าน</li>";
        } else if (visibleMsgs.length === 0) {
          chatEl.innerHTML = "<li>ลานหมู่บ้านเงียบสงบ ลองกดปุ่มทักทายด่วนหรือพิมพ์คุยกับเพื่อนได้เลย!</li>";
        } else {
          chatEl.innerHTML = visibleMsgs.map(function (m) {
            var tStr = formatThaiTime(m.ts);
            var isMine = state.myUid && m.uid === state.myUid;
            var tools = isMine ? "" : (
              " <button type=\"button\" class=\"btn btn-village-report\" data-msg-id=\"" + escapeHtml(m.id) + "\" data-msg-alias=\"" + escapeHtml(m.alias) + "\" data-msg-text=\"" + escapeHtml(m.text) + "\">รายงาน</button>" +
              " <button type=\"button\" class=\"btn btn-village-block\" data-block-uid=\"" + escapeHtml(m.uid) + "\" data-block-alias=\"" + escapeHtml(m.alias) + "\">ซ่อน/บล็อก</button>"
            );
            return "<li><strong>" + escapeHtml(m.alias) + "</strong> (" + escapeHtml(tStr) + "): " + escapeHtml(m.text) + tools + "</li>";
          }).join("");
        }
      }
    }

    if (coopEl) {
      var goal = 10000;
      var pct = Math.min(100, Math.round((state.coopPoints / goal) * 100));
      coopEl.textContent = "ภารกิจรวมพลังชุมชนไทยออนไลน์: " + state.coopPoints + " / " + goal + " แต้ม (" + pct + "%) - ช่วยกันสะสมแต้มทั้งเซิร์ฟเวอร์";
    }
  }

  function pollPresence() {
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function" || !isOnlineReady()) {
      renderVillageScreen();
      return Promise.resolve();
    }
    return core.fbGet("presence").then(function (data) {
      var now = Date.now();
      var diff = computePresenceDiff(state.onlineMap, data, now, state.myUid);
      state.onlineMap = diff.nextMap;
      state.lastPollAt = now;

      if (!state.baselineReady) {
        state.baselineReady = true;
        var total = Object.keys(state.onlineMap).length;
        if (total > 1) {
          pushPresenceLog("join", "เพื่อนในชุมชน " + (total - 1) + " คน", now, "ออนไลน์อยู่ก่อนหน้านี้");
        }
      } else {
        if (diff.joined.length > 0) {
          diff.joined.forEach(function (p) {
            pushPresenceLog("join", p.alias, now);
          });
          playSfx("playPlayerJoinChime");
          if (prefs.announceJoinLeave) {
            var joinNames = diff.joined.map(function (p) { return p.alias; }).join(", ");
            announce(joinNames + " เข้าสู่เกมแล้ว", "polite");
          }
        }
        if (diff.left.length > 0) {
          diff.left.forEach(function (p) {
            pushPresenceLog("leave", p.alias, now);
          });
          playSfx("playPlayerLeaveChime");
          if (prefs.announceJoinLeave) {
            var leftNames = diff.left.map(function (p) { return p.alias; }).join(", ");
            announce(leftNames + " ออกจากเกมแล้ว", "polite");
          }
        }
      }
      renderVillageScreen();
    }).catch(function () {
      renderMainSocialStrip();
    });
  }

  function pollVillageChat() {
    if (state.chatPollBusy) return Promise.resolve();
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function" || !isOnlineReady()) return Promise.resolve();
    state.chatPollBusy = true;
    var req = (typeof core.fbGetQuery === "function")
      ? core.fbGetQuery("free_table", 'orderBy="ts"&limitToLast=30').catch(function () { return core.fbGet("free_table"); })
      : core.fbGet("free_table");
    return req.then(function (data) {
      if (!data || typeof data !== "object") {
        state.latestMessages = [];
        state.chatBaselineReady = true;
        renderVillageScreen();
        return;
      }
      var rows = Object.keys(data).map(function (k) {
        var o = data[k] || {};
        return {
          id: k,
          alias: String(o.alias || "นักเดินทาง"),
          text: String(o.text || ""),
          ts: Number(o.ts) || 0,
          uid: String(o.uid || "")
        };
      }).filter(function (r) { return r.text.length > 0 && !isSenderBlocked(r.uid, r.alias); });

      rows.sort(function (a, b) { return b.ts - a.ts; });
      var top20 = rows.slice(0, 20);

      if (!state.chatBaselineReady) {
        top20.forEach(function (r) { state.lastChatIds[r.id] = true; });
        state.chatBaselineReady = true;
      } else {
        var newMsgs = [];
        top20.forEach(function (r) {
          if (!state.lastChatIds[r.id]) {
            state.lastChatIds[r.id] = true;
            if (!state.myUid || r.uid !== state.myUid) {
              newMsgs.push(r);
            }
          }
        });
        if (newMsgs.length > 0) {
          var newest = newMsgs[0];
          playSfx("playVillageChatPing");
          if (prefs.announceChat) {
            var myName = getMyAlias();
            var isMention = myName && newest.text.indexOf(myName) !== -1;
            announce(
              (isMention ? "มีเพื่อนส่งกำลังใจหรือเรียกชื่อคุณ! " : "แชตลานหมู่บ้านจาก ") + newest.alias + ": " + newest.text,
              isMention ? "assertive" : "polite"
            );
          }
        }
      }

      state.latestMessages = top20;
      renderVillageScreen();
    }).catch(function () {}).finally(function () { state.chatPollBusy = false; });
  }

  function pollCoopStats() {
    var core = getOnlineCore();
    if (!core || typeof core.fbGet !== "function" || !isOnlineReady()) return Promise.resolve();
    return core.fbGet("community_stats").then(function (st) {
      if (st && typeof st.coopPoints === "number") {
        state.coopPoints = st.coopPoints;
        renderVillageScreen();
      }
    }).catch(function () {});
  }

  function sendVillageMessage(customText, silentConfirm) {
    var core = getOnlineCore();
    if (!core || typeof core.fbPost !== "function") {
      announce("ระบบออนไลน์ยังไม่พร้อมใช้งานครับ");
      return Promise.resolve(false);
    }
    if (!isOnlineReady()) {
      announce("กรุณาเปิดโหมดออนไลน์ก่อนส่งข้อความที่ลานหมู่บ้านครับ");
      return Promise.resolve(false);
    }
    if (typeof core.checkRateLimit === "function") {
      var waitSec = core.checkRateLimit("village_chat_send", 2000);
      if (waitSec > 0) {
        announce("กรุณารออีก " + waitSec + " วินาทีก่อนส่งข้อความถัดไปครับ");
        return Promise.resolve(false);
      }
    }
    var inp = getEl("village-chat-input");
    var rawTxt = customText != null ? String(customText) : (inp ? inp.value : "");
    var cleanTxt = (typeof core.cleanText === "function") ? core.cleanText(rawTxt, 220) : String(rawTxt || "").trim().slice(0, 220);
    if (!cleanTxt) {
      announce("กรุณาพิมพ์ข้อความก่อนกดส่งครับ");
      if (inp) { try { inp.focus(); } catch (_) {} }
      return Promise.resolve(false);
    }

    var resolveId = (typeof core.resolveAuthIdentity === "function")
      ? core.resolveAuthIdentity()
      : (typeof core.ensureAnonAuth === "function"
          ? core.ensureAnonAuth().then(function (s) { return { token: s && s.idToken ? s.idToken : "", uid: s && s.localId ? String(s.localId) : (state.myUid || "") }; })
          : Promise.resolve({ token: "", uid: state.myUid || "" }));

    return resolveId.then(function (authInfo) {
      var activeUid = (authInfo && authInfo.uid) ? String(authInfo.uid) : (state.myUid || "");
      if (activeUid) state.myUid = activeUid;
      var payload = {
        alias: String(getMyAlias() || "นักเดินทาง").slice(0, 40),
        text: String(cleanTxt).slice(0, 240),
        ts: Date.now(),
        uid: activeUid
      };
      return core.fbPost("free_table", payload, authInfo && authInfo.token ? authInfo.token : undefined);
    }).then(function () {
      if (inp && customText == null) inp.value = "";
      if (!silentConfirm) announce("ส่งข้อความขึ้นลานหมู่บ้านเรียบร้อยแล้วครับ");
      return pollVillageChat().then(function () { return true; });
    }).catch(function (err) {
      var isOffline = (typeof navigator !== "undefined" && navigator.onLine === false);
      var msgText = (err && err.message) ? String(err.message) : "";
      if (isOffline) {
        announce("ส่งข้อความไม่สำเร็จ ไม่พบสัญญาณอินเทอร์เน็ตในขณะนี้ครับ");
      } else if (msgText.indexOf("401") >= 0 || msgText.indexOf("403") >= 0) {
        announce("ส่งข้อความไม่สำเร็จ เซิร์ฟเวอร์ปฏิเสธสิทธิ์ (รหัส " + msgText + ") อาจเกิดจากสิทธิ์บัญชีหมดอายุหรือถูกปิดแชท กรุณารีเฟรชหน้าแล้วลองใหม่ครับ");
      } else {
        announce("ส่งข้อความไม่สำเร็จ (" + (msgText || "ระบบขัดข้องชั่วคราว") + ") กรุณาลองส่งใหม่อีกครั้งครับ");
      }
      return false;
    });
  }

  function sendCheerToFriend(targetAlias) {
    if (!targetAlias) return;
    var msg = "ส่งกำลังใจและข้าวเหนียวมะม่วงให้คุณ " + targetAlias + " สู้ ๆ นะครับ!";
    sendVillageMessage(msg, true).then(function (ok) {
      if (ok) {
        playSfx("playHealChime");
        if (typeof window !== "undefined" && window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.awardReward === "function") {
          window.ThaiHistoryPlayerHub.awardReward(5, 5, "ส่งกำลังใจให้เพื่อนในลานหมู่บ้าน");
        }
        announce("ส่งกำลังใจให้ " + targetAlias + " แล้ว คุณได้รับ 5 เบี้ยทอง และ 5 เกียรติยศครับ", "polite");
      }
    });
  }

  function contributeCoopTeamPoints() {
    var core = getOnlineCore();
    if (!core || typeof core.incrementStat !== "function" || !isOnlineReady()) {
      announce("กรุณาเปิดโหมดออนไลน์ก่อนร่วมภารกิจชุมชนครับ");
      return;
    }
    if (typeof core.checkRateLimit === "function") {
      var waitSec = core.checkRateLimit("village_coop_boost", 30000);
      if (waitSec > 0) {
        announce("คุณเพิ่งเติมพลังชุมชนไปครับ รออีก " + waitSec + " วินาทีค่อยกดใหม่นะ");
        return;
      }
    }
    core.incrementStat(10, "ลานหมู่บ้านออนไลน์").then(function () {
      playSfx("playForgeUpgrade");
      if (typeof window !== "undefined" && window.ThaiHistoryPlayerHub && typeof window.ThaiHistoryPlayerHub.awardReward === "function") {
        window.ThaiHistoryPlayerHub.awardReward(15, 10, "ร่วมภารกิจรวมพลังชุมชนออนไลน์");
      }
      announce("เติมพลังให้ชุมชนไทยออนไลน์เพิ่ม 10 แต้มแล้ว! คุณได้รับ 15 เบี้ยทอง และ 10 เกียรติยศครับ", "polite");
      pollCoopStats();
    }).catch(function () {
      announce("ยังไม่สามารถส่งแต้มรวมพลังได้ขณะนี้ กรุณาลองใหม่ภายหลังครับ");
    });
  }

  function announceOnlineRosterNow() {
    if (!isOnlineReady()) {
      announce("กำลังเชื่อมต่อรายชื่อเพื่อนออนไลน์จากเซิร์ฟเวอร์ครับ", "assertive");
      return;
    }
    var list = getOnlineListSorted();
    if (list.length === 0) {
      announce("กำลังเช็กรายชื่อเพื่อนที่ออนไลน์อยู่ครับ", "assertive");
      pollPresence();
      return;
    }
    var summary = "ออนไลน์ตอนนี้ทั้งหมด " + list.length + " คน ได้แก่ " +
      list.slice(0, 8).map(function (p) {
        return p.alias + (p.uid === state.myUid ? " (คุณ)" : "") + " " + p.activity;
      }).join(", ");
    if (state.presenceLog.length > 0) {
      var lastEv = state.presenceLog[0];
      summary += " ล่าสุดเมื่อ " + lastEv.timeStr + " " + lastEv.alias + " " + (lastEv.type === "join" ? "เข้าสู่เกม" : "ออกจากเกม");
    }
    announce(summary, "assertive");
  }

  function openVillageScreen() {
    state.isVillageOpen = true;
    if (typeof window !== "undefined" && window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openScreen === "function") {
      window.ThaiHistoryNav.openScreen("screen-village-square");
    } else {
      var sec = getEl("screen-village-square");
      if (sec) {
        sec.classList.remove("hidden");
        sec.hidden = false;
        sec.setAttribute("aria-hidden", "false");
      }
    }
    sendHeartbeat(false);
    pollPresence();
    pollVillageChat();
    pollCoopStats();
    var heading = getEl("village-heading");
    if (heading) { try { heading.focus(); } catch (_) {} }
    announce("เปิดลานหมู่บ้านออนไลน์แล้ว คุณสามารถดูรายชื่อเพื่อนที่ออนไลน์ ประวัติเข้า-ออกเกม และแชตคุยกันได้ทันทีครับ", "polite");
  }


  function runPollCycle() {
    if (typeof document !== "undefined" && document.hidden) return;
    if (!isOnlineReady()) {
      renderMainSocialStrip();
      return;
    }
    pollPresence();
    var sec = getEl("screen-village-square");
    state.isVillageOpen = !!(sec && !sec.classList.contains("hidden"));
    pollVillageChat();
  }

  function startLiveLoops() {
    if (state.started) return;
    state.started = true;
    if (isOnlineReady()) {
      sendHeartbeat(false).then(function () {
        pollPresence();
        pollVillageChat();
        pollCoopStats();
      });
    } else {
      renderMainSocialStrip();
    }

    state.heartbeatTimer = setInterval(function () {
      if (typeof document !== "undefined" && document.hidden) return;
      if (isOnlineReady()) sendHeartbeat(false);
    }, HEARTBEAT_MS);

    state.pollTimer = setInterval(function () {
      runPollCycle();
    }, POLL_ACTIVE_MS);
  }

  function renderQuickPhraseButtons() {
    var box = getEl("village-quick-phrases");
    if (!box) return;
    box.innerHTML = QUICK_PHRASES.map(function (q) {
      return "<button type=\"button\" class=\"btn btn-village-quick\" data-quick-id=\"" + escapeHtml(q.id) + "\">" + escapeHtml(q.label) + "</button>";
    }).join("");
  }

  function bindUI() {
    loadPrefs();
    renderQuickPhraseButtons();

    function bind(id, fn) {
      var el = getEl(id);
      if (el) el.addEventListener("click", fn);
    }

    bind("btn-quick-village", openVillageScreen);
    var chatListEl = getEl("village-chat-list");
    if (chatListEl) {
      chatListEl.addEventListener("click", function (ev) {
        var blk = ev.target && ev.target.closest ? ev.target.closest(".btn-village-block") : null;
        if (blk) {
          blockSender(blk.getAttribute("data-block-uid") || "", blk.getAttribute("data-block-alias") || "");
          return;
        }
        var rep = ev.target && ev.target.closest ? ev.target.closest(".btn-village-report") : null;
        if (rep) {
          reportVillageMessage(rep.getAttribute("data-msg-id") || "", rep.getAttribute("data-msg-alias") || "", rep.getAttribute("data-msg-text") || "");
        }
      });
    }
    bind("btn-open-village-square", openVillageScreen);
    bind("btn-strip-open-village", openVillageScreen);
    bind("btn-strip-read-online", announceOnlineRosterNow);

    bind("btn-village-refresh", function () {
      sendHeartbeat(false);
      pollPresence();
      pollVillageChat();
      pollCoopStats();
      announce("รีเฟรชรายชื่อเพื่อนและแชตลานหมู่บ้านเรียบร้อยแล้วครับ");
    });

    bind("btn-village-toggle-presence-alert", function () {
      prefs.announceJoinLeave = !prefs.announceJoinLeave;
      savePrefs();
      renderVillageScreen();
      announce(prefs.announceJoinLeave ? "เปิดแจ้งเตือนเมื่อมีเพื่อนเข้าหรือออกจากเกมแล้วครับ" : "ปิดแจ้งเตือนเพื่อนเข้า-ออกเกมชั่วคราวแล้วครับ");
    });

    bind("btn-village-toggle-chat-alert", function () {
      prefs.announceChat = !prefs.announceChat;
      savePrefs();
      renderVillageScreen();
      announce(prefs.announceChat ? "เปิดแจ้งเตือนข้อความแชตใหม่ในลานหมู่บ้านแล้วครับ" : "ปิดแจ้งเตือนข้อความแชตใหม่ชั่วคราวแล้วครับ");
    });

    bind("btn-village-send-chat", function () {
      sendVillageMessage(null, false);
    });

    var chatInput = getEl("village-chat-input");
    if (chatInput) {
      chatInput.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          sendVillageMessage(null, false);
        }
      });
    }

    var quickBox = getEl("village-quick-phrases");
    if (quickBox) {
      quickBox.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest(".btn-village-quick") : null;
        if (!btn) return;
        var qid = btn.getAttribute("data-quick-id");
        var found = QUICK_PHRASES.filter(function (q) { return q.id === qid; })[0];
        if (found) sendVillageMessage(found.text, false);
      });
    }

    var rosterEl = getEl("village-online-roster");
    if (rosterEl) {
      rosterEl.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest(".btn-village-cheer") : null;
        if (!btn) return;
        var alias = btn.getAttribute("data-cheer-alias");
        if (alias) sendCheerToFriend(alias);
      });
    }

    bind("btn-village-coop-boost", contributeCoopTeamPoints);

    bind("btn-village-go-rooms", function () {
      if (typeof window !== "undefined" && window.ThaiHistoryNav && typeof window.ThaiHistoryNav.openScreen === "function") {
        window.ThaiHistoryNav.openScreen("screen-online-hub");
      }
      announce("ย้ายไปยังหน้าห้องกลุ่มออนไลน์แล้ว คุณสามารถสร้างห้องหรือเข้าร่วมห้องกับเพื่อนได้เลยครับ");
    });

    bind("btn-quick-safe-exit", function () {
      sendKeepaliveOfflineBeacon();
    });

    // Global Blind-First Shortcuts: Alt+L (Who is online), Alt+V (Open Village Square)
    document.addEventListener("keydown", function (ev) {
      if (!ev || !ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      var k = String(ev.key || "").toLowerCase();
      if (k === "l") {
        ev.preventDefault();
        announceOnlineRosterNow();
      } else if (k === "v") {
        ev.preventDefault();
        openVillageScreen();
      }
    });

    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", sendKeepaliveOfflineBeacon);
      window.addEventListener("beforeunload", sendKeepaliveOfflineBeacon);
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden && isOnlineReady()) {
          sendHeartbeat(false);
          pollPresence();
        }
      });
    }

    startLiveLoops();
  }

  var api = {
    version: VILLAGE_VERSION,
    QUICK_PHRASES: QUICK_PHRASES,
    SCREEN_ACTIVITY_MAP: SCREEN_ACTIVITY_MAP,
    computePresenceDiff: computePresenceDiff,
    formatThaiTime: formatThaiTime,
    openVillageScreen: openVillageScreen,
    announceOnlineRosterNow: announceOnlineRosterNow,
    sendVillageMessage: sendVillageMessage,
    sendCheerToFriend: sendCheerToFriend,
    sendHeartbeat: sendHeartbeat,
    onPlayerLogin: function () {
      state.sessionJoinedAt = Date.now();
      sendHeartbeat(false).then(function () {
        pollPresence();
        pollVillageChat();
        pollCoopStats();
      });
    },
    getOnlineCount: function () { return Object.keys(state.onlineMap).length; },
    getPresenceLog: function () { return state.presenceLog.slice(); }
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryOnlineVillage = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindUI);
      } else {
        bindUI();
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
