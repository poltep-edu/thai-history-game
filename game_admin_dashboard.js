/* THAI HISTORY - LIFE THROUGH TIME (v19.1.0 Live Admin Dashboard)
 * Replaces confusing external external analytics setup with direct Firebase RTDB live stats.
 * Reads only existing public/admin nodes allowed by firebase_rules_v15_0.json (Spark 0 THB).
 * Also loads admin-only /bug_reports and /moderation_reports with explicit Google Admin token.
 */
(function () {
  "use strict";

  var FB_BASE = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";

  function el(id) { return document.getElementById(id); }

  function announce(msg, prio) {
    if (typeof window.announce === "function") window.announce(msg, prio || "polite");
  }

  function getAdminToken() {
    try {
      if (typeof window.ThaiHistoryGetAdminToken === "function") {
        return window.ThaiHistoryGetAdminToken() || "";
      }
    } catch (_) {}
    return "";
  }

  function getFreshAdminToken(forceRefresh) {
    try {
      if (typeof window.ThaiHistoryGetFreshAdminToken === "function") {
        return Promise.resolve(window.ThaiHistoryGetFreshAdminToken(!!forceRefresh)).then(function (t) {
          return typeof t === "string" ? t.trim() : "";
        });
      }
    } catch (_) {}
    return Promise.resolve(getAdminToken());
  }

  function fbFetch(path, useAuth, isRetry) {
    var tokP = useAuth ? getFreshAdminToken(!!isRetry) : Promise.resolve("");
    return tokP.then(function (tok) {
      var qs = "?t=" + Date.now();
      if (tok) qs += "&auth=" + encodeURIComponent(tok);
      var ctrl = (typeof AbortController === "function") ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 6000) : null;
      return fetch(FB_BASE + "/" + path + ".json" + qs, ctrl ? { signal: ctrl.signal } : {})
        .then(function (r) {
          if (timer) clearTimeout(timer);
          if (!r.ok) {
            if (useAuth && !isRetry && (r.status === 400 || r.status === 401)) {
              return fbFetch(path, true, true);
            }
            var err = new Error(r.status === 401 ? "สิทธิ์ผู้ดูแลระบบหมดอายุ (HTTP 401) กรุณายืนยันตัวตนบัญชี Google ผู้ดูแลระบบใหม่อีกครั้งครับ" : ("HTTP " + r.status));
            err.status = r.status;
            throw err;
          }
          return r.json();
        })
        .catch(function (e) {
          if (timer) clearTimeout(timer);
          throw e;
        });
    });
  }

  function countKeys(obj) {
    return (obj && typeof obj === "object") ? Object.keys(obj).length : 0;
  }

  function formatTime(ts) {
    if (!ts) return "-";
    try {
      var d = new Date(Number(ts));
      if (isNaN(d.getTime())) return String(ts);
      return d.toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" });
    } catch (_) {
      return String(ts);
    }
  }

  function buildOnlineListLines(presenceObj) {
    if (!presenceObj || typeof presenceObj !== "object") {
      return { onlineCount: 0, totalSeen: 0, names: [] };
    }
    var now = Date.now();
    var keys = Object.keys(presenceObj);
    var online = [];
    for (var i = 0; i < keys.length; i++) {
      var rec = presenceObj[keys[i]];
      if (!rec || typeof rec !== "object") continue;
      var lastTs = Number(rec.ts || rec.lastSeen || rec.updatedAt || 0);
      var isRecent = lastTs > 0 && (now - lastTs) < 5 * 60 * 1000;
      if (isRecent) {
        online.push(String(rec.name || rec.alias || rec.displayName || "ผู้เล่นนิรนาม").slice(0, 32));
      }
    }
    return {
      onlineCount: online.length,
      totalSeen: keys.length,
      names: online.slice(0, 12)
    };
  }

  function buildLeaderboardTop(lbObj) {
    if (!lbObj || typeof lbObj !== "object") return { count: 0, topLines: [] };
    var rows = [];
    Object.keys(lbObj).forEach(function (k) {
      var r = lbObj[k];
      if (!r || typeof r !== "object") return;
      var score = Number(r.score || r.points || r.xp || 0);
      var name = String(r.name || r.alias || "ผู้เล่น").slice(0, 30);
      rows.push({ name: name, score: score });
    });
    rows.sort(function (a, b) { return b.score - a.score; });
    var lines = rows.slice(0, 5).map(function (r, idx) {
      return (idx + 1) + ". " + r.name + " (" + r.score + " คะแนน)";
    });
    return { count: rows.length, topLines: lines };
  }

  function renderTextList(ulEl, lines, emptyMsg) {
    if (!ulEl) return;
    ulEl.innerHTML = "";
    if (!lines || !lines.length) {
      var liEmpty = document.createElement("li");
      liEmpty.textContent = emptyMsg;
      ulEl.appendChild(liEmpty);
      return;
    }
    for (var i = 0; i < lines.length; i++) {
      var li = document.createElement("li");
      li.textContent = lines[i];
      ulEl.appendChild(li);
    }
  }

  function loadLiveStats() {
    var statusEl = el("admin-live-stats-status");
    var listEl = el("admin-live-stats-list");
    if (statusEl) statusEl.textContent = "กำลังดึงข้อมูลผู้เล่นสดจากเซิร์ฟเวอร์ Firebase...";
    announce("กำลังโหลดสถิติผู้เล่นสดจากเซิร์ฟเวอร์", "polite");

    var hasAdminToken = !!getAdminToken();
    var reqs = {
      presence: fbFetch("presence", false).catch(function () { return null; }),
      leaderboard: fbFetch("leaderboard", false).catch(function () { return null; }),
      guilds: fbFetch("guilds", false).catch(function () { return null; }),
      public_rooms: fbFetch("public_rooms", false).catch(function () { return null; }),
      world_boss: fbFetch("world_boss", false).catch(function () { return null; }),
      online_market: fbFetch("online_market", false).catch(function () { return null; }),
      historical_wall: fbFetch("historical_wall", false).catch(function () { return null; }),
      speedruns: fbFetch("speedruns", false).catch(function () { return null; }),
      community_stats: fbFetch("community_stats", false).catch(function () { return null; }),
      bug_reports: hasAdminToken ? fbFetch("bug_reports", true).catch(function () { return null; }) : Promise.resolve(null),
      moderation_reports: hasAdminToken ? fbFetch("moderation_reports", true).catch(function () { return null; }) : Promise.resolve(null)
    };

    var keys = Object.keys(reqs);
    Promise.all(keys.map(function (k) { return reqs[k]; })).then(function (vals) {
      var d = {};
      for (var i = 0; i < keys.length; i++) d[keys[i]] = vals[i];

      var pInfo = buildOnlineListLines(d.presence);
      var lbInfo = buildLeaderboardTop(d.leaderboard);
      var bossHp = (d.world_boss && typeof d.world_boss === "object" && d.world_boss.hp != null)
        ? Number(d.world_boss.hp) + " / " + Number(d.world_boss.maxHp || d.world_boss.hp)
        : "ยังไม่มีบอสโลกที่เปิดใช้งาน";

      var summaryLines = [
        "ผู้เล่นออนไลน์ใน 5 นาทีล่าสุด: " + pInfo.onlineCount + " คน (จากประวัติการเข้าล่าสุด " + pInfo.totalSeen + " รายการ)",
        pInfo.names.length ? ("รายชื่อที่กำลังออนไลน์: " + pInfo.names.join(", ")) : "รายชื่อที่กำลังออนไลน์: ยังไม่มีผู้เล่นออนไลน์ในช่วง 5 นาทีนี้",
        "จำนวนผู้เล่นที่มีชื่อบนตารางอันดับ: " + lbInfo.count + " คน",
        "จำนวนสำนัก (Guilds): " + countKeys(d.guilds) + " สำนัก",
        "ห้องเล่นร่วมกันที่เปิดอยู่: " + countKeys(d.public_rooms) + " ห้อง",
        "รายการสินค้าในตลาดกลาง: " + countKeys(d.online_market) + " รายการ",
        "โพสต์บนกำแพงประวัติศาสตร์: " + countKeys(d.historical_wall) + " โพสต์",
        "สถิติจับเวลา (Speedrun): " + countKeys(d.speedruns) + " รายการ",
        "สถานะบอสโลก: " + bossHp
      ];

      if (hasAdminToken) {
        summaryLines.push("รายงานบั๊กจากผู้เล่น (สิทธิ์ผู้ดูแล): " + countKeys(d.bug_reports) + " รายการ");
        summaryLines.push("รายงานแจ้งพฤติกรรมผู้เล่น (สิทธิ์ผู้ดูแล): " + countKeys(d.moderation_reports) + " รายการ");
      } else {
        summaryLines.push("รายงานบั๊กและรายงานพฤติกรรม: กรุณากดเข้าสู่ระบบด้วยบัญชี Google ด้านบนก่อนจึงจะดูจำนวนได้");
      }

      if (lbInfo.topLines.length) {
        summaryLines.push("5 อันดับคะแนนสูงสุด: " + lbInfo.topLines.join(" | "));
      }

      renderTextList(listEl, summaryLines, "ยังไม่มีข้อมูลสถิติจากเซิร์ฟเวอร์");
      var stamp = new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      if (statusEl) statusEl.textContent = "อัปเดตสถิติสดจาก Firebase แล้วเมื่อเวลา " + stamp + " น.";
      window.__thLastLiveStatsText = summaryLines.join("\n");
      announce("โหลดสถิติผู้เล่นสดเสร็จแล้ว ตอนนี้ออนไลน์ " + pInfo.onlineCount + " คน และมีผู้เล่นบนตารางอันดับ " + lbInfo.count + " คน", "polite");
    }).catch(function () {
      if (statusEl) statusEl.textContent = "ดึงข้อมูลจาก Firebase ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง";
      announce("โหลดสถิติผู้เล่นสดไม่สำเร็จ", "assertive");
    });
  }

  // =========================================================================
  // v30.0.0 SUPER ADMIN PRIVACY-SAFE SYSTEM HEALTH DASHBOARD (ZERO PII)
  // Aggregates counts only: NEVER outputs real names, emails, full UIDs, or tokens.
  // =========================================================================
  var HEALTH_ACTIVE_TTL_MS = 90000;

  function aggregatePresenceHealthSafe(presenceObj, nowMs) {
    var out = {
      onlinePlayers: 0,
      totalConnections: 0,
      byEra: Object.create(null),
      byCity: Object.create(null)
    };
    if (!presenceObj || typeof presenceObj !== "object") return out;
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    var uids = Object.keys(presenceObj);
    for (var i = 0; i < uids.length; i++) {
      var node = presenceObj[uids[i]];
      if (!node || typeof node !== "object") continue;

      var bestRec = null;
      var connCount = 0;
      var legacyTs = (typeof node.ts === "number") ? node.ts : ((typeof node.lastSeen === "number") ? node.lastSeen : 0);
      if (legacyTs > 0) {
        if ((now - legacyTs) <= HEALTH_ACTIVE_TTL_MS) {
          connCount = 1;
          bestRec = node;
        }
      } else {
        var cKeys = Object.keys(node);
        for (var j = 0; j < cKeys.length; j++) {
          var c = node[cKeys[j]];
          if (!c || typeof c !== "object") continue;
          var cTs = (typeof c.ts === "number") ? c.ts : ((typeof c.lastSeen === "number") ? c.lastSeen : 0);
          if (cTs > 0 && (now - cTs) <= HEALTH_ACTIVE_TTL_MS) {
            connCount += 1;
            if (!bestRec || cTs >= Number(bestRec.ts || bestRec.lastSeen || 0)) {
              bestRec = c;
            }
          }
        }
      }

      if (connCount > 0 && bestRec) {
        out.onlinePlayers += 1;
        out.totalConnections += connCount;
        var hiddenLoc = Boolean(bestRec.locationHidden === true || bestRec.cityId === "hidden" || bestRec.eraId === "hidden");
        var eraLabel = hiddenLoc ? "ซ่อนตำแหน่ง" : String(bestRec.eraName || bestRec.eraId || "ไม่ระบุยุค").replace(/[\r\n]/g, " ").slice(0, 48);
        var cityLabel = hiddenLoc ? "ซ่อนตำแหน่ง" : String(bestRec.cityName || bestRec.cityId || "ไม่ระบุเมือง").replace(/[\r\n]/g, " ").slice(0, 48);
        out.byEra[eraLabel] = (out.byEra[eraLabel] || 0) + 1;
        out.byCity[cityLabel] = (out.byCity[cityLabel] || 0) + 1;
      }
    }
    return out;
  }

  function formatBreakdownMap(mapObj, emptyText) {
    var keys = Object.keys(mapObj || {});
    if (!keys.length) return emptyText || "ยังไม่มีผู้เล่นออนไลน์";
    keys.sort(function (a, b) { return (mapObj[b] || 0) - (mapObj[a] || 0); });
    return keys.slice(0, 10).map(function (k) { return k + " " + mapObj[k] + " คน"; }).join(", ");
  }

  function restoreButtonFocusSafe(btnEl) {
    if (!btnEl || typeof btnEl.focus !== "function") return;
    try {
      btnEl.focus({ preventScroll: true });
    } catch (_) {
      try { btnEl.focus(); } catch (__) {}
    }
  }

  function loadSystemHealthDashboard(options) {
    var opts = (options && typeof options === "object") ? options : {};
    var statusEl = el("admin-health-status");
    var listEl = el("admin-health-metrics-list");
    var refreshBtn = opts.triggerEl || el("btn-admin-refresh-health");

    var verifySuperAdmin = function () {
      if (typeof window.ThaiHistoryEnsureSuperAdminSession === "function") {
        return window.ThaiHistoryEnsureSuperAdminSession({
          interactive: opts.interactive === true,
          actionLabel: "ดูสถานะสุขภาพระบบ"
        });
      }
      return Promise.resolve({
        ok: false,
        reason: "missing_gate",
        message: "ไม่พบระบบตรวจสอบสิทธิ์ผู้ดูแลสูงสุด (Super Admin) ไม่สามารถเข้าถึงหน้าสถานะสุขภาพระบบได้"
      });
    };

    if (statusEl) statusEl.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดและดึงสถานะสุขภาพระบบ...";
    return verifySuperAdmin().then(function (authRes) {
      if (!authRes || !authRes.ok) {
        var denyMsg = (authRes && authRes.message) ? String(authRes.message) : "เฉพาะผู้ดูแลสูงสุด (Super Admin) เท่านั้นที่สามารถดูสถานะสุขภาพระบบได้ครับ";
        if (statusEl) statusEl.textContent = denyMsg;
        renderTextList(listEl, [], "ล็อกการเข้าถึง: กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุดก่อนจึงจะดูสถานะสุขภาพระบบได้");
        announce(denyMsg, "assertive");
        restoreButtonFocusSafe(refreshBtn);
        return { ok: false, denied: true, reason: (authRes && authRes.reason) || "not_super_admin" };
      }

      var tStart = Date.now();
      return Promise.all([
        fbFetch("presence", true).catch(function () { return null; }),
        fbFetch("public_rooms", true).catch(function () { return null; }),
        fbFetch("parties", true).catch(function () { return null; })
      ]).then(function (vals) {
        var probeLatencyMs = Math.max(0, Date.now() - tStart);
        var presAgg = aggregatePresenceHealthSafe(vals[0], Date.now());
        var roomsCount = countKeys(vals[1]);
        var partiesCount = countKeys(vals[2]);

        var localHealth = null;
        try {
          if (window.ThaiHistoryWorldState && window.ThaiHistoryWorldState.health && typeof window.ThaiHistoryWorldState.health.getSnapshot === "function") {
            localHealth = window.ThaiHistoryWorldState.health.getSnapshot();
          }
        } catch (_) {}

        var pmConnected = localHealth ? localHealth.firebaseConnected : false;
        var pmReconnecting = localHealth ? localHealth.firebaseReconnecting : false;
        var fbStatusText = pmConnected
          ? "เชื่อมต่อ Firebase เรียลไทม์ปกติ (Connected)"
          : (pmReconnecting ? "กำลังเชื่อมต่อใหม่ (Reconnecting)" : "โหมด REST ปกติ / ยังไม่เปิด WebSocket");
        var avgLatencyText = (localHealth && typeof localHealth.avgLatencyMs === "number")
          ? (probeLatencyMs + " ms (เฉลี่ยล่าสุด " + localHealth.avgLatencyMs + " ms)")
          : (probeLatencyMs + " ms");
        var appVer = (localHealth && localHealth.appVersion)
          ? localHealth.appVersion
          : ((window.THAI_HISTORY_VERSION && window.THAI_HISTORY_VERSION.version) ? window.THAI_HISTORY_VERSION.version : "30.0.0");

        var lines = [
          "จำนวนผู้เล่นออนไลน์ปัจจุบัน (90 วินาทีล่าสุด): " + presAgg.onlinePlayers + " คน",
          "จำนวนการเชื่อมต่อทั้งหมด (Active Connections รวมหลายแท็บ): " + presAgg.totalConnections + " การเชื่อมต่อ",
          "ผู้เล่นแยกตามยุค: " + formatBreakdownMap(presAgg.byEra, "ยังไม่มีผู้เล่นออนไลน์"),
          "ผู้เล่นแยกตามเมือง: " + formatBreakdownMap(presAgg.byCity, "ยังไม่มีผู้เล่นออนไลน์"),
          "สถานะการเชื่อมต่อ Firebase: " + fbStatusText,
          "ความหน่วงโดยประมาณ (Latency): " + avgLatencyText,
          "จำนวนคำขอที่ล้มเหลว (Failed Requests): " + (localHealth ? localHealth.failedRequests : 0) + " ครั้ง (จากทั้งหมด " + (localHealth ? localHealth.totalRequests : 0) + " คำขอ)",
          "จำนวนครั้งที่เชื่อมต่อใหม่ (Reconnects): " + (localHealth ? localHealth.reconnectCount : 0) + " ครั้ง",
          "สถานะการซิงก์เซฟ (Save Pending / Save Failed / Transaction Conflicts): รอส่ง " + (localHealth ? localHealth.savePending : 0) + " | ล้มเหลว " + (localHealth ? localHealth.saveFailed : 0) + " | ชนเวอร์ชันเซฟ " + (localHealth ? localHealth.transactionConflicts : 0) + " ครั้ง",
          "จำนวนห้องเล่นและปาร์ตี้ที่เปิดอยู่: ห้องเล่น " + roomsCount + " ห้อง | ปาร์ตี้ " + partiesCount + " กลุ่ม",
          "เวอร์ชันเกมที่ทำงานอยู่: v" + appVer
        ];

        renderTextList(listEl, lines, "ยังไม่มีข้อมูลสถานะสุขภาพระบบ");
        var stamp = new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        if (statusEl) statusEl.textContent = "อัปเดตสถานะสุขภาพระบบแล้วเมื่อเวลา " + stamp + " น. (เฉพาะตัวเลขรวม ไม่เปิดเผยข้อมูลส่วนตัว)";
        window.__thLastHealthSummaryText = lines.join("\n");
        announce("อัปเดตสถานะสุขภาพระบบแล้ว ผู้เล่นออนไลน์ " + presAgg.onlinePlayers + " คน การเชื่อมต่อ " + presAgg.totalConnections + " จุด ความหน่วง " + probeLatencyMs + " มิลลิวินาที", "polite");
        restoreButtonFocusSafe(refreshBtn);
        return {
          ok: true,
          onlinePlayers: presAgg.onlinePlayers,
          totalConnections: presAgg.totalConnections,
          roomsCount: roomsCount,
          partiesCount: partiesCount,
          latencyMs: probeLatencyMs,
          appVersion: appVer,
          lines: lines
        };
      }).catch(function () {
        var errMsg = "โหลดสถานะสุขภาพระบบไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองกดรีเฟรชใหม่อีกครั้ง";
        if (statusEl) statusEl.textContent = errMsg;
        announce(errMsg, "assertive");
        restoreButtonFocusSafe(refreshBtn);
        return { ok: false, reason: "fetch_failed" };
      });
    });
  }

  function loadModerationReports() {
    var ul = el("admin-mod-report-list");
    var st = el("admin-reports-status");
    if (!getAdminToken()) {
      renderTextList(ul, [], "กรุณากดปุ่มเข้าสู่ระบบผู้ดูแลด้วยบัญชี Google ด้านบนก่อนดูรายงานพฤติกรรมผู้เล่นครับ");
      if (st) st.textContent = "ยังไม่ได้เข้าสู่ระบบบัญชี Google ผู้ดูแล";
      announce("กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลก่อนดูรายงานพฤติกรรมผู้เล่น", "assertive");
      return;
    }
    if (st) st.textContent = "กำลังโหลดรายงานพฤติกรรมผู้เล่น...";
    fbFetch("moderation_reports", true).then(function (data) {
      if (!data || typeof data !== "object") {
        renderTextList(ul, [], "ยังไม่มีรายงานแจ้งพฤติกรรมผู้เล่น");
        if (st) st.textContent = "โหลดรายงานพฤติกรรมเสร็จแล้ว (0 รายการ)";
        return;
      }
      var rows = Object.keys(data).map(function (k) { return data[k]; }).filter(Boolean);
      rows.sort(function (a, b) { return Number(b.ts || 0) - Number(a.ts || 0); });
      var lines = rows.slice(0, 15).map(function (r) {
        return "[" + formatTime(r.ts) + "] ผู้แจ้ง: " + String(r.reporter || r.by || "ไม่ระบุ") + " | เรื่อง: " + String(r.reason || r.msg || "-");
      });
      renderTextList(ul, lines, "ยังไม่มีรายงานแจ้งพฤติกรรมผู้เล่น");
      if (st) st.textContent = "โหลดรายงานพฤติกรรมเสร็จแล้ว (" + rows.length + " รายการ)";
      announce("พบรายงานพฤติกรรมผู้เล่น " + rows.length + " รายการ", "polite");
    }).catch(function (err) {
      var msg = (err && err.status === 401)
        ? "ไม่มีสิทธิ์อ่านข้อมูล กรุณาล็อกอินบัญชี Google ของผู้ดูแลใหม่อีกครั้ง"
        : "โหลดรายงานพฤติกรรมไม่สำเร็จ";
      renderTextList(ul, [], msg);
      if (st) st.textContent = msg;
      announce(msg, "assertive");
    });
  }

  function loadCloudBugReportsSafe() {
    var ul = el("admin-bug-inbox-list");
    var st = el("admin-reports-status");
    if (!getAdminToken()) {
      renderTextList(ul, [], "กรุณากดปุ่มเข้าสู่ระบบผู้ดูแลด้วยบัญชี Google ด้านบนก่อนดูรายงานบั๊กจากเครื่องผู้เล่นครับ");
      if (st) st.textContent = "ยังไม่ได้เข้าสู่ระบบบัญชี Google ผู้ดูแล";
      announce("กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลก่อนดูรายงานบั๊ก", "assertive");
      return;
    }
    if (st) st.textContent = "กำลังโหลดรายงานบั๊กจากเครื่องผู้เล่น...";
    fbFetch("bug_reports", true).then(function (data) {
      if (!data || typeof data !== "object") {
        renderTextList(ul, [], "ยังไม่มีรายงานบั๊กจากเครื่องผู้เล่น");
        if (st) st.textContent = "โหลดรายงานบั๊กเสร็จแล้ว (0 รายการ)";
        return;
      }
      var rows = Object.keys(data).map(function (k) { return data[k]; }).filter(Boolean);
      rows.sort(function (a, b) { return Number(b.ts || 0) - Number(a.ts || 0); });
      var lines = rows.slice(0, 15).map(function (r) {
        return "[" + formatTime(r.ts) + "] " + String(r.msg || "-") + " (" + String(r.src || "-") + ":" + Number(r.line || 0) + ")";
      });
      renderTextList(ul, lines, "ยังไม่มีรายงานบั๊กจากเครื่องผู้เล่น");
      if (st) st.textContent = "โหลดรายงานบั๊กเสร็จแล้ว (" + rows.length + " รายการ)";
      announce("พบรายงานบั๊กจากเครื่องผู้เล่น " + rows.length + " รายการ", "polite");
    }).catch(function (err) {
      var msg = (err && err.status === 401)
        ? "ไม่มีสิทธิ์อ่านข้อมูล กรุณาล็อกอินบัญชี Google ของผู้ดูแลใหม่อีกครั้ง"
        : "โหลดรายงานบั๊กจากผู้เล่นไม่สำเร็จ";
      renderTextList(ul, [], msg);
      if (st) st.textContent = msg;
      announce(msg, "assertive");
    });
  }

  function formatUptimeThai(sec) {
    var s = Math.max(0, Math.floor(Number(sec || 0)));
    var hrs = Math.floor(s / 3600);
    var mins = Math.floor((s % 3600) / 60);
    var rem = s % 60;
    if (hrs > 0) return hrs + " ชั่วโมง " + mins + " นาที " + rem + " วินาที (" + s + " วินาที)";
    if (mins > 0) return mins + " นาที " + rem + " วินาที (" + s + " วินาที)";
    return rem + " วินาที";
  }

  function loadVpsHealthStatus(opts) {
    var options = opts || {};
    var statusEl = el("admin-vps-health-status");
    var listEl = el("admin-vps-health-list");
    var refreshBtn = options.triggerEl || el("btn-admin-load-vps-health");
    var apiBase = (window.THAI_HISTORY_VPS_CONFIG && typeof window.THAI_HISTORY_VPS_CONFIG.apiBase === "string")
      ? window.THAI_HISTORY_VPS_CONFIG.apiBase.trim().replace(/\/+$/, "")
      : "https://119-59-110-39.sslip.io";

    if (statusEl) statusEl.textContent = "กำลังตรวจสอบสถานะเซิร์ฟเวอร์ VPS (" + apiBase + "/health)...";

    var fetcher = (window.ThaiHistoryVpsClient && typeof window.ThaiHistoryVpsClient.fetchHealth === "function")
      ? window.ThaiHistoryVpsClient.fetchHealth()
      : fetch(apiBase + "/health", { method: "GET", headers: { Accept: "application/json" } })
          .then(function (r) {
            return r.json().catch(function () { return null; }).then(function (d) {
              return { ok: Boolean(r.ok && d && d.status === "ok"), status: r.status, data: d };
            });
          })
          .catch(function (err) {
            return { ok: false, error: err && err.message ? err.message : "network_error", data: null };
          });

    return Promise.resolve(fetcher).then(function (res) {
      if (!res || !res.ok || !res.data) {
        var failMsg = "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ VPS ได้ในขณะนี้ ระบบเกมจะใช้ระบบสำรอง Firebase อัตโนมัติ";
        if (statusEl) statusEl.textContent = failMsg;
        renderTextList(listEl, [], failMsg);
        announce(failMsg, "assertive");
        restoreButtonFocusSafe(refreshBtn);
        return { ok: false, error: (res && res.error) || "vps_unreachable" };
      }
      var d = res.data;
      var metrics = {
        uptimeSec: Number(d.uptimeSec || 0),
        onlinePlayers: Number(d.onlinePlayers || 0),
        totalConnections: Number(d.totalConnections || 0),
        activeRooms: Number(d.activeRooms || 0),
        activeParties: Number(d.activeParties || 0),
        totalRegisteredPlayers: Number(d.totalRegisteredPlayers || 0),
        openMarketListings: Number(d.openMarketListings || 0)
      };
      var lines = [
        "สถานะเซิร์ฟเวอร์หลัก VPS: ออนไลน์ปกติ (" + String(d.service || "thai-history-game-server") + ")",
        "เวลาทำงานต่อเนื่อง (uptimeSec): " + formatUptimeThai(metrics.uptimeSec),
        "ผู้เล่นออนไลน์สดบน VPS (onlinePlayers): " + metrics.onlinePlayers + " คน",
        "จำนวนการเชื่อมต่อ WebSocket ทั้งหมด (totalConnections): " + metrics.totalConnections + " จุด",
        "จำนวนโซน/ห้องที่เปิดใช้งานอยู่ (activeRooms): " + metrics.activeRooms + " โซน",
        "จำนวนปาร์ตี้ที่กำลังเล่นอยู่ (activeParties): " + metrics.activeParties + " ปาร์ตี้",
        "ผู้เล่นลงทะเบียนทั้งหมดในฐานข้อมูล VPS (totalRegisteredPlayers): " + metrics.totalRegisteredPlayers + " บัญชี",
        "รายการสินค้าที่เปิดขายในตลาดกลาง (openMarketListings): " + metrics.openMarketListings + " รายการ"
      ];
      renderTextList(listEl, lines, "ไม่พบข้อมูลเซิร์ฟเวอร์ VPS");
      var stamp = formatTime(Date.now());
      var okStatus = "เซิร์ฟเวอร์ VPS ออนไลน์ปกติ (อัปเดตเมื่อ " + stamp + " น.) — ผู้เล่นออนไลน์ " + metrics.onlinePlayers + " คน, ปาร์ตี้ " + metrics.activeParties + ", ตลาด " + metrics.openMarketListings + " รายการ";
      if (statusEl) statusEl.textContent = okStatus;
      window.__thLastVpsHealthText = lines.join("\n");
      announce(okStatus, "polite");
      restoreButtonFocusSafe(refreshBtn);
      return { ok: true, metrics: metrics, lines: lines, data: d };
    });
  }

  // =========================================================================
  // v31.3.0 SUPER ADMIN SERVER-LEVEL CONTROLS (UID rlruYYwU5ZMJiVQYBv61oT87wPo1 ONLY)
  // 1. Live Online Players Linear Overview (GET /api/admin/overview)
  // 2. Live Server-Wide WebSocket Broadcast (POST /api/admin/broadcast)
  // 3. Server Redeem Code Creator - Non-P2W Cosmetics/Titles (POST /api/admin/redeem/create)
  // 4. One-Click System Self-Check, Instant Backup, Gmail OTP Test, Player Kick/Ban/Unban, Thai Logs
  // =========================================================================
  function loadVpsAdminOverview(opts) {
    var options = opts || {};
    var statusEl = el("admin-vps-overview-status");
    var listEl = el("admin-vps-online-players-list");
    var triggerBtn = options.triggerEl || el("btn-admin-load-vps-overview");

    if (statusEl) statusEl.textContent = "กำลังตรวจสอบสิทธิ์ผู้ดูแลสูงสุดและโหลดรายชื่อผู้เล่นออนไลน์สดจาก VPS...";
    return getFreshAdminToken(false).then(function (tok) {
      if (!tok) {
        var noTokMsg = "กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุด (Super Admin) ด้านบนก่อนครับ";
        if (statusEl) statusEl.textContent = noTokMsg;
        renderTextList(listEl, [], noTokMsg);
        announce(noTokMsg, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_ADMIN_TOKEN" };
      }
      var vps = window.ThaiHistoryVpsClient;
      if (!vps || typeof vps.getAdminOverview !== "function") {
        var noClientMsg = "ไม่พบตัวเชื่อมต่อเซิร์ฟเวอร์ VPS ครับ";
        if (statusEl) statusEl.textContent = noClientMsg;
        announce(noClientMsg, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_VPS_CLIENT" };
      }
      return vps.getAdminOverview(tok).then(function (res) {
        if (!res || !res.ok || !res.data) {
          var denyMsg = (res && res.status === 403)
            ? "ปฏิเสธการเข้าถึง (HTTP 403): เฉพาะผู้ดูแลสูงสุด Super Admin เท่านั้นที่ใช้งานได้ครับ"
            : ((res && res.data && res.data.message) || "โหลดข้อมูลภาพรวมผู้เล่นสดจาก VPS ไม่สำเร็จครับ");
          if (statusEl) statusEl.textContent = denyMsg;
          renderTextList(listEl, [], denyMsg);
          announce(denyMsg, "assertive");
          restoreButtonFocusSafe(triggerBtn);
          return { ok: false, status: (res && res.status) || 0, error: (res && res.error) || "FAILED" };
        }
        var d = res.data;
        var players = Array.isArray(d.onlinePlayersList) ? d.onlinePlayersList : [];
        var stats = d.stats || {};
        var lines = players.map(function (p, idx) {
          return (idx + 1) + ". " + String(p.displayName || "นักเดินทาง") +
            " | เลเวล " + Number(p.level || 1) +
            " | ทอง " + Number(p.gold || 0) +
            " | โซน: " + String(p.eraId || "-") + " / " + String(p.cityId || "-") + " / " + String(p.roomId || "-") +
            " (" + (p.locationHidden ? "ซ่อนตำแหน่ง" : ("พิกัด " + Number(p.x || 0) + "," + Number(p.y || 0))) + ")";
        });
        renderTextList(listEl, lines, "ยังไม่มีผู้เล่นเชื่อมต่อ WebSocket ออนไลน์อยู่ในขณะนี้");
        var okMsg = "อัปเดตภาพรวม VPS แล้ว: ออนไลน์สด " + players.length + " คน | เซฟในระบบ " + Number(stats.totalSaves || 0) +
          " บัญชี | กิลด์ " + Number(stats.totalGuilds || 0) + " กิลด์ | โค้ดกิจกรรม " + (Array.isArray(d.redeemCodes) ? d.redeemCodes.length : 0) + " โค้ด";
        if (statusEl) statusEl.textContent = okMsg;
        announce(okMsg, "polite");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: true, data: d, players: players };
      });
    });
  }

  function sendVpsLiveBroadcast(message, severity) {
    var statusEl = el("admin-vps-broadcast-status");
    var txt = String(message || "").trim().slice(0, 320);
    if (!txt) {
      var emptyMsg = "กรุณาพิมพ์ข้อความประกาศสดก่อนกดส่งครับ";
      if (statusEl) statusEl.textContent = emptyMsg;
      announce(emptyMsg, "assertive");
      return Promise.resolve({ ok: false, error: "EMPTY_MESSAGE" });
    }
    if (statusEl) statusEl.textContent = "กำลังส่งประกาศสดไปยังผู้เล่นออนไลน์ทุกคนบนเซิร์ฟเวอร์ VPS...";
    return getFreshAdminToken(false).then(function (tok) {
      if (!tok) {
        var noTok = "กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุดก่อนส่งประกาศครับ";
        if (statusEl) statusEl.textContent = noTok;
        announce(noTok, "assertive");
        return { ok: false, error: "NO_ADMIN_TOKEN" };
      }
      var vps = window.ThaiHistoryVpsClient;
      if (!vps || typeof vps.sendAdminBroadcast !== "function") {
        return { ok: false, error: "NO_VPS_CLIENT" };
      }
      return vps.sendAdminBroadcast(txt, severity || "info", tok).then(function (res) {
        if (res && res.ok && res.data) {
          var recips = Number(res.data.recipients || 0);
          var okMsg = "ส่งประกาศสดทั้งเซิร์ฟเวอร์ VPS สำเร็จแล้ว! (ผู้เล่นที่ออนไลน์รับข้อความทันที " + recips + " คน)";
          if (statusEl) statusEl.textContent = okMsg;
          announce(okMsg, "assertive");
          return { ok: true, recipients: recips, data: res.data };
        }
        var errMsg = (res && res.status === 403)
          ? "ปฏิเสธสิทธิ์ (HTTP 403): เฉพาะ Super Admin เท่านั้นที่ส่งประกาศทั้งเซิร์ฟเวอร์ได้ครับ"
          : ((res && res.data && res.data.message) || "ส่งประกาศสดผ่าน VPS ไม่สำเร็จครับ");
        if (statusEl) statusEl.textContent = errMsg;
        announce(errMsg, "assertive");
        return { ok: false, status: (res && res.status) || 0, error: (res && res.error) || "FAILED" };
      });
    });
  }

  function createVpsRedeemCode(payload) {
    var statusEl = el("admin-redeem-status");
    var p = payload && typeof payload === "object" ? payload : {};
    var code = String(p.code || "").trim().toUpperCase();
    var title = String(p.title || "").trim();
    if (code.length < 4 || title.length < 2) {
      var badMsg = "กรุณากรอกรหัสโค้ดอย่างน้อย 4 ตัวอักษร และชื่อของรางวัลอย่างน้อย 2 ตัวอักษรครับ";
      if (statusEl) statusEl.textContent = badMsg;
      announce(badMsg, "assertive");
      return Promise.resolve({ ok: false, error: "INVALID_INPUT" });
    }
    if (statusEl) statusEl.textContent = "กำลังสร้างโค้ด " + code + " บนเซิร์ฟเวอร์ VPS...";
    return getFreshAdminToken(false).then(function (tok) {
      if (!tok) {
        var noTok = "กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุดก่อนสร้างโค้ดกิจกรรมครับ";
        if (statusEl) statusEl.textContent = noTok;
        announce(noTok, "assertive");
        return { ok: false, error: "NO_ADMIN_TOKEN" };
      }
      var vps = window.ThaiHistoryVpsClient;
      if (!vps || typeof vps.createAdminRedeemCode !== "function") {
        return { ok: false, error: "NO_VPS_CLIENT" };
      }
      return vps.createAdminRedeemCode(p, tok).then(function (res) {
        if (res && res.ok && res.data && res.data.redeemCode) {
          var rc = res.data.redeemCode;
          var okMsg = "สร้างโค้ดกิจกรรม " + rc.code + " (" + rc.title + ") สำเร็จแล้ว! จำกัดสิทธิ์สูงสุด " + Number(rc.maxUses || 0) + " ครั้ง";
          if (statusEl) statusEl.textContent = okMsg;
          announce(okMsg, "assertive");
          return { ok: true, redeemCode: rc };
        }
        var errMsg = (res && res.status === 403)
          ? "ปฏิเสธสิทธิ์ (HTTP 403): เฉพาะ Super Admin เท่านั้นที่สร้างโค้ดได้ครับ"
          : ((res && res.data && res.data.message) || "สร้างโค้ดไม่สำเร็จ (รหัสโค้ดอาจซ้ำหรือรูปแบบไม่ถูกต้อง)");
        if (statusEl) statusEl.textContent = errMsg;
        announce(errMsg, "assertive");
        return { ok: false, status: (res && res.status) || 0, error: (res && res.error) || "FAILED" };
      });
    });
  }

  var pendingPlayerAction = null;

  function formatAdminDenyMessage(res, fallbackMsg) {
    if (res && res.status === 403) {
      return "ปฏิเสธสิทธิ์ (HTTP 403): เฉพาะผู้ดูแลสูงสุด Super Admin เท่านั้นที่ใช้งานคำสั่งนี้ได้ครับ";
    }
    if (res && res.data && typeof res.data.message === "string" && res.data.message.trim()) {
      return res.data.message.trim();
    }
    if (res && typeof res.message === "string" && res.message.trim()) {
      return res.message.trim();
    }
    return fallbackMsg || "ดำเนินการไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ";
  }

  function runAdminSelfCheck(opts) {
    var options = opts || {};
    var statusEl = el("admin-self-check-status");
    var listEl = el("admin-self-check-list");
    var triggerBtn = options.triggerEl || el("btn-admin-self-check");

    if (statusEl) statusEl.textContent = "กำลังตรวจสุขภาพระบบทั้งหมดบนเซิร์ฟเวอร์ VPS...";
    announce("กำลังตรวจสุขภาพระบบทั้งหมดบนเซิร์ฟเวอร์ กรุณารอสักครู่ครับ", "polite");

    return getFreshAdminToken(false).then(function (tok) {
      if (!tok) {
        var noTok = "กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุดด้านบนก่อนตรวจสุขภาพระบบครับ";
        if (statusEl) statusEl.textContent = noTok;
        renderTextList(listEl, [], noTok);
        announce(noTok, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_ADMIN_TOKEN" };
      }
      var vps = window.ThaiHistoryVpsClient;
      if (!vps || typeof vps.getAdminSelfCheck !== "function") {
        var noClient = "ไม่พบตัวเชื่อมต่อเซิร์ฟเวอร์ VPS ครับ";
        if (statusEl) statusEl.textContent = noClient;
        announce(noClient, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_VPS_CLIENT" };
      }
      return vps.getAdminSelfCheck(tok).then(function (res) {
        if (!res || !res.ok || !res.data) {
          var errMsg = formatAdminDenyMessage(res, "ตรวจสุขภาพระบบไม่สำเร็จ กรุณาตรวจสอบว่าเซิร์ฟเวอร์ออนไลน์อยู่ครับ");
          if (statusEl) statusEl.textContent = errMsg;
          renderTextList(listEl, [], errMsg);
          announce(errMsg, "assertive");
          restoreButtonFocusSafe(triggerBtn);
          return { ok: false, status: (res && res.status) || 0, error: (res && res.error) || "FAILED" };
        }
        var d = res.data;
        var checks = d.checks || {};
        var stats = d.stats || {};
        var lines = [
          "สรุปผลรวม: " + String(d.summary || "ตรวจสอบระบบเรียบร้อยแล้ว"),
          "รุ่นเซิร์ฟเวอร์: v" + String(d.version || "31.3.0") + " | เปิดใช้งานต่อเนื่อง: " + formatUptimeThai(d.uptimeSec)
        ];
        var checkKeys = ["db", "auth", "smtp", "memory", "realtime"];
        for (var i = 0; i < checkKeys.length; i++) {
          var item = checks[checkKeys[i]];
          if (item && typeof item === "object") {
            var badge = item.ok ? "ปกติ" : "ควรตรวจสอบ";
            lines.push("[" + badge + "] " + String(item.label || checkKeys[i]) + ": " + String(item.detail || "-"));
          }
        }
        lines.push(
          "สถิติเซิร์ฟเวอร์: ออนไลน์ " + Number(stats.onlinePlayers || 0) +
          " คน | ลงทะเบียน " + Number(stats.totalRegisteredPlayers || 0) +
          " บัญชี | เซฟข้ามเครื่อง " + Number(stats.totalSaves || 0) +
          " ชุด | กิลด์ " + Number(stats.totalGuilds || 0) +
          " กิลด์ | บัญชีถูกแบน " + Number(stats.bannedPlayers || 0) + " บัญชี"
        );
        renderTextList(listEl, lines, "ไม่พบผลการตรวจสุขภาพระบบ");
        var summaryMsg = String(d.summary || "ตรวจสุขภาพระบบทั้งหมดเสร็จเรียบร้อยแล้วครับ") + " (อัปเดตเมื่อ " + formatTime(Date.now()) + " น.)";
        if (statusEl) statusEl.textContent = summaryMsg;
        announce(summaryMsg, d.ok ? "polite" : "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: true, data: d, lines: lines };
      });
    });
  }

  function triggerAdminBackup(opts) {
    var options = opts || {};
    var statusEl = el("admin-backup-status");
    var triggerBtn = options.triggerEl || el("btn-admin-backup-now");

    if (statusEl) statusEl.textContent = "กำลังสำรองฐานข้อมูลเกมทั้งหมดบนเซิร์ฟเวอร์ VPS...";
    announce("กำลังสำรองฐานข้อมูลเกม กรุณารอสักครู่ครับ", "polite");

    return getFreshAdminToken(false).then(function (tok) {
      if (!tok) {
        var noTok = "กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุดด้านบนก่อนสั่งสำรองข้อมูลครับ";
        if (statusEl) statusEl.textContent = noTok;
        announce(noTok, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_ADMIN_TOKEN" };
      }
      var vps = window.ThaiHistoryVpsClient;
      if (!vps || typeof vps.triggerAdminBackup !== "function") {
        var noClient = "ไม่พบตัวเชื่อมต่อเซิร์ฟเวอร์ VPS ครับ";
        if (statusEl) statusEl.textContent = noClient;
        announce(noClient, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_VPS_CLIENT" };
      }
      return vps.triggerAdminBackup(tok).then(function (res) {
        if (res && res.ok && res.data && res.data.backup) {
          var b = res.data.backup;
          var okMsg = String(res.data.message || ("สำรองฐานข้อมูลเกมสำเร็จแล้ว ชื่อไฟล์ " + b.fileName)) +
            " (ขนาด " + Number(b.sizeBytes || 0) + " ไบต์ เมื่อ " + formatTime(b.createdAt) + " น.)";
          if (statusEl) statusEl.textContent = okMsg;
          announce(okMsg, "assertive");
          restoreButtonFocusSafe(triggerBtn);
          return { ok: true, backup: b };
        }
        var errMsg = formatAdminDenyMessage(res, "สำรองฐานข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ");
        if (statusEl) statusEl.textContent = errMsg;
        announce(errMsg, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, status: (res && res.status) || 0, error: (res && res.error) || "FAILED" };
      });
    });
  }

  function testAdminSmtp(toEmail, opts) {
    var options = opts || {};
    var statusEl = el("admin-smtp-test-status");
    var triggerBtn = options.triggerEl || el("btn-admin-smtp-test");
    var email = String(toEmail || "").trim().toLowerCase();

    if (email && email.indexOf("@") === -1) {
      var badEmail = "รูปแบบอีเมลปลายทางไม่ถูกต้องครับ กรุณาตรวจสอบหรือเว้นว่างเพื่อส่งเข้าอีเมลผู้ส่งหลัก";
      if (statusEl) statusEl.textContent = badEmail;
      announce(badEmail, "assertive");
      restoreButtonFocusSafe(triggerBtn);
      return Promise.resolve({ ok: false, error: "INVALID_EMAIL" });
    }

    if (statusEl) statusEl.textContent = "กำลังทดสอบส่งอีเมล Gmail OTP จากเซิร์ฟเวอร์ VPS...";
    announce("กำลังทดสอบส่งอีเมล Gmail OTP กรุณารอสักครู่ครับ", "polite");

    return getFreshAdminToken(false).then(function (tok) {
      if (!tok) {
        var noTok = "กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุดด้านบนก่อนทดสอบส่งอีเมลครับ";
        if (statusEl) statusEl.textContent = noTok;
        announce(noTok, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_ADMIN_TOKEN" };
      }
      var vps = window.ThaiHistoryVpsClient;
      if (!vps || typeof vps.testAdminSmtp !== "function") {
        var noClient = "ไม่พบตัวเชื่อมต่อเซิร์ฟเวอร์ VPS ครับ";
        if (statusEl) statusEl.textContent = noClient;
        announce(noClient, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_VPS_CLIENT" };
      }
      return vps.testAdminSmtp(email, tok).then(function (res) {
        if (res && res.ok && res.data) {
          var okMsg = String(res.data.message || "ส่งอีเมลทดสอบ Gmail OTP สำเร็จแล้วครับ");
          if (statusEl) statusEl.textContent = okMsg;
          announce(okMsg, "assertive");
          restoreButtonFocusSafe(triggerBtn);
          return { ok: true, data: res.data };
        }
        var errMsg = formatAdminDenyMessage(res, "ทดสอบส่งอีเมล Gmail OTP ไม่สำเร็จ กรุณาตั้งค่า Gmail App Password ด้วยเมนูข้อ 2 บนเซิร์ฟเวอร์ครับ");
        if (statusEl) statusEl.textContent = errMsg;
        announce(errMsg, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, status: (res && res.status) || 0, error: (res && res.error) || "FAILED" };
      });
    });
  }

  function closePlayerActionConfirm(restoreFocus) {
    var box = el("admin-players-confirm-box");
    var reasonInp = el("admin-players-action-reason");
    var prevTrigger = pendingPlayerAction && pendingPlayerAction.triggerEl;
    pendingPlayerAction = null;
    if (reasonInp) reasonInp.value = "";
    if (box) {
      box.classList.add("hidden");
      box.setAttribute("hidden", "");
    }
    if (restoreFocus && prevTrigger) {
      restoreButtonFocusSafe(prevTrigger);
    }
  }

  function openPlayerActionConfirm(player, action, triggerEl) {
    var box = el("admin-players-confirm-box");
    var descEl = el("admin-players-confirm-desc");
    var headEl = el("admin-players-confirm-heading");
    var reasonInp = el("admin-players-action-reason");
    var actThai = action === "kick" ? "เตะออกจากเซิร์ฟเวอร์" : (action === "ban" ? "แบนบัญชี" : "ปลดแบนบัญชี");
    var name = String((player && player.displayName) || "ผู้เล่น");

    pendingPlayerAction = {
      uid: String((player && player.uid) || ""),
      displayName: name,
      action: action,
      triggerEl: triggerEl || null
    };

    var promptMsg = "ยืนยันการ" + actThai + "ผู้เล่น \"" + name + "\" หรือไม่? กรุณากรอกเหตุผล (ถ้ามี) แล้วกดปุ่มยืนยันดำเนินการครับ";
    if (descEl) descEl.textContent = promptMsg;
    if (reasonInp) {
      reasonInp.value = action === "unban" ? "ปลดแบนโดยผู้ดูแลระบบ" : "";
    }
    if (box) {
      box.classList.remove("hidden");
      box.removeAttribute("hidden");
    }
    announce(promptMsg, "assertive");
    if (headEl && typeof headEl.focus === "function") {
      try { headEl.focus(); } catch (_) {}
    }
  }

  function executeAdminPlayerAction(uid, action, reason) {
    var statusEl = el("admin-players-status");
    var actThai = action === "kick" ? "เตะผู้เล่น" : (action === "ban" ? "แบนผู้เล่น" : "ปลดแบนผู้เล่น");
    if (statusEl) statusEl.textContent = "กำลัง" + actThai + "...";
    announce("กำลังดำเนินการ" + actThai + " กรุณารอสักครู่ครับ", "polite");

    return getFreshAdminToken(false).then(function (tok) {
      if (!tok) {
        var noTok = "กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุดด้านบนก่อนดำเนินการครับ";
        if (statusEl) statusEl.textContent = noTok;
        announce(noTok, "assertive");
        return { ok: false, error: "NO_ADMIN_TOKEN" };
      }
      var vps = window.ThaiHistoryVpsClient;
      if (!vps || typeof vps.runAdminPlayerAction !== "function") {
        var noClient = "ไม่พบตัวเชื่อมต่อเซิร์ฟเวอร์ VPS ครับ";
        if (statusEl) statusEl.textContent = noClient;
        announce(noClient, "assertive");
        return { ok: false, error: "NO_VPS_CLIENT" };
      }
      return vps.runAdminPlayerAction(uid, action, reason || "", tok).then(function (res) {
        closePlayerActionConfirm(false);
        if (res && res.ok && res.data) {
          var okMsg = String(res.data.message || ("ดำเนินการ" + actThai + "เรียบร้อยแล้วครับ"));
          if (statusEl) statusEl.textContent = okMsg;
          announce(okMsg, "assertive");
          var searchInp = el("admin-players-search");
          loadAdminPlayers(searchInp ? searchInp.value : "", { silent: true }).catch(function () {});
          return { ok: true, data: res.data };
        }
        var errMsg = formatAdminDenyMessage(res, "ไม่สามารถ" + actThai + "ได้ในขณะนี้ครับ");
        if (statusEl) statusEl.textContent = errMsg;
        announce(errMsg, "assertive");
        return { ok: false, status: (res && res.status) || 0, error: (res && res.error) || "FAILED" };
      });
    });
  }

  function renderAdminPlayersList(listEl, players) {
    if (!listEl) return;
    listEl.textContent = "";
    if (!Array.isArray(players) || players.length === 0) {
      var emptyLi = document.createElement("li");
      emptyLi.textContent = "ไม่พบรายชื่อผู้เล่นที่ตรงกับคำค้นหา";
      listEl.appendChild(emptyLi);
      return;
    }
    for (var i = 0; i < players.length; i++) {
      (function (p) {
        var li = document.createElement("li");
        li.style.marginBottom = "10px";

        var info = document.createElement("div");
        var statusTxt = p.online ? "ออนไลน์อยู่" : "ออฟไลน์";
        var banTxt = p.banned ? (" | ถูกแบน (" + String(p.banReason || "ไม่ระบุเหตุผล") + ")") : "";
        info.textContent = String(p.displayName || "นักเดินทาง") +
          " | เลเวล " + Number(p.level || 1) +
          " | ทอง " + Number(p.gold || 0) +
          " | สถานะ: " + statusTxt + banTxt;
        li.appendChild(info);

        var actionsRow = document.createElement("div");
        actionsRow.className = "btn-group";
        actionsRow.style.marginTop = "4px";

        if (p.uid === "rlruYYwU5ZMJiVQYBv61oT87wPo1") {
          var badge = document.createElement("span");
          badge.className = "muted";
          badge.textContent = "บัญชีผู้ดูแลสูงสุด (ป้องกันการเตะหรือแบน)";
          actionsRow.appendChild(badge);
        } else {
          var btnKick = document.createElement("button");
          btnKick.type = "button";
          btnKick.className = "btn";
          btnKick.style.minHeight = "44px";
          btnKick.textContent = "เตะออก";
          btnKick.setAttribute("aria-label", "เตะผู้เล่น " + String(p.displayName || "นักเดินทาง") + " ออกจากเซิร์ฟเวอร์");
          btnKick.addEventListener("click", function () {
            openPlayerActionConfirm(p, "kick", btnKick);
          });
          actionsRow.appendChild(btnKick);

          if (p.banned) {
            var btnUnban = document.createElement("button");
            btnUnban.type = "button";
            btnUnban.className = "btn btn-primary";
            btnUnban.style.minHeight = "44px";
            btnUnban.textContent = "ปลดแบน";
            btnUnban.setAttribute("aria-label", "ปลดแบนผู้เล่น " + String(p.displayName || "นักเดินทาง"));
            btnUnban.addEventListener("click", function () {
              openPlayerActionConfirm(p, "unban", btnUnban);
            });
            actionsRow.appendChild(btnUnban);
          } else {
            var btnBan = document.createElement("button");
            btnBan.type = "button";
            btnBan.className = "btn";
            btnBan.style.minHeight = "44px";
            btnBan.textContent = "แบนผู้เล่น";
            btnBan.setAttribute("aria-label", "แบนบัญชีผู้เล่น " + String(p.displayName || "นักเดินทาง"));
            btnBan.addEventListener("click", function () {
              openPlayerActionConfirm(p, "ban", btnBan);
            });
            actionsRow.appendChild(btnBan);
          }
        }
        li.appendChild(actionsRow);
        listEl.appendChild(li);
      })(players[i]);
    }
  }

  function loadAdminPlayers(query, opts) {
    var options = opts || {};
    var statusEl = el("admin-players-status");
    var listEl = el("admin-players-list");
    var triggerBtn = options.triggerEl || el("btn-admin-load-players");
    var q = String(query || "").trim();

    if (!options.silent) {
      if (statusEl) statusEl.textContent = "กำลังโหลดรายชื่อผู้เล่นจากเซิร์ฟเวอร์ VPS...";
      announce("กำลังโหลดรายชื่อผู้เล่นในเซิร์ฟเวอร์ กรุณารอสักครู่ครับ", "polite");
    }

    return getFreshAdminToken(false).then(function (tok) {
      if (!tok) {
        var noTok = "กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุดด้านบนก่อนโหลดรายชื่อผู้เล่นครับ";
        if (statusEl) statusEl.textContent = noTok;
        renderTextList(listEl, [], noTok);
        if (!options.silent) announce(noTok, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_ADMIN_TOKEN" };
      }
      var vps = window.ThaiHistoryVpsClient;
      if (!vps || typeof vps.getAdminPlayers !== "function") {
        var noClient = "ไม่พบตัวเชื่อมต่อเซิร์ฟเวอร์ VPS ครับ";
        if (statusEl) statusEl.textContent = noClient;
        if (!options.silent) announce(noClient, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_VPS_CLIENT" };
      }
      return vps.getAdminPlayers(q, 60, tok).then(function (res) {
        if (!res || !res.ok || !res.data) {
          var errMsg = formatAdminDenyMessage(res, "โหลดรายชื่อผู้เล่นไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ");
          if (statusEl) statusEl.textContent = errMsg;
          renderTextList(listEl, [], errMsg);
          if (!options.silent) announce(errMsg, "assertive");
          restoreButtonFocusSafe(triggerBtn);
          return { ok: false, status: (res && res.status) || 0, error: (res && res.error) || "FAILED" };
        }
        var players = Array.isArray(res.data.players) ? res.data.players : [];
        renderAdminPlayersList(listEl, players);
        var okMsg = "พบผู้เล่น " + players.length + " บัญชี (ออนไลน์อยู่ " + Number(res.data.onlineCount || 0) + " คน)";
        if (!options.silent) {
          if (statusEl) statusEl.textContent = okMsg + " — เลือกปุ่มเตะ แบน หรือปลดแบนในรายการด้านล่างได้ทันที";
          announce(okMsg, "polite");
          restoreButtonFocusSafe(triggerBtn);
        }
        return { ok: true, players: players, data: res.data };
      });
    });
  }

  function loadAdminLogs(limit, opts) {
    var options = opts || {};
    var statusEl = el("admin-logs-status");
    var listEl = el("admin-logs-list");
    var triggerBtn = options.triggerEl || el("btn-admin-load-logs");

    if (statusEl) statusEl.textContent = "กำลังโหลดบันทึกเหตุการณ์และข้อผิดพลาดล่าสุดแบบภาษาไทย...";
    announce("กำลังโหลดบันทึกข้อผิดพลาดล่าสุดจากเซิร์ฟเวอร์ครับ", "polite");

    return getFreshAdminToken(false).then(function (tok) {
      if (!tok) {
        var noTok = "กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลสูงสุดด้านบนก่อนดูบันทึกเซิร์ฟเวอร์ครับ";
        if (statusEl) statusEl.textContent = noTok;
        renderTextList(listEl, [], noTok);
        announce(noTok, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_ADMIN_TOKEN" };
      }
      var vps = window.ThaiHistoryVpsClient;
      if (!vps || typeof vps.getAdminLogs !== "function") {
        var noClient = "ไม่พบตัวเชื่อมต่อเซิร์ฟเวอร์ VPS ครับ";
        if (statusEl) statusEl.textContent = noClient;
        announce(noClient, "assertive");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: false, error: "NO_VPS_CLIENT" };
      }
      return vps.getAdminLogs(limit || 50, tok).then(function (res) {
        if (!res || !res.ok || !res.data) {
          var errMsg = formatAdminDenyMessage(res, "โหลดบันทึกเหตุการณ์ไม่สำเร็จ กรุณาลองใหม่อีกครั้งครับ");
          if (statusEl) statusEl.textContent = errMsg;
          renderTextList(listEl, [], errMsg);
          announce(errMsg, "assertive");
          restoreButtonFocusSafe(triggerBtn);
          return { ok: false, status: (res && res.status) || 0, error: (res && res.error) || "FAILED" };
        }
        var logs = Array.isArray(res.data.logs) ? res.data.logs : [];
        var lines = logs.map(function (entry) {
          var lvl = entry.level === "error" ? "ข้อผิดพลาด" : (entry.level === "warn" ? "คำเตือน" : "ปกติ");
          return "[" + formatTime(entry.ts) + "] [" + lvl + "] (" + String(entry.category || "system") + ") " + String(entry.message || "-");
        });
        renderTextList(listEl, lines, "ยังไม่มีบันทึกเหตุการณ์หรือข้อผิดพลาดล่าสุดบนเซิร์ฟเวอร์");
        var okMsg = "โหลดบันทึกล่าสุดแล้วทั้งหมด " + logs.length + " รายการ (เรียงจากใหม่สุดไปเก่าสุด อัปเดตเมื่อ " + formatTime(Date.now()) + " น.)";
        if (statusEl) statusEl.textContent = okMsg;
        announce(okMsg, "polite");
        restoreButtonFocusSafe(triggerBtn);
        return { ok: true, logs: logs, lines: lines };
      });
    });
  }

  function bindEvents() {
    var bStats = el("btn-admin-load-live-stats");
    if (bStats) bStats.addEventListener("click", loadLiveStats);

    var bCopyStats = el("btn-admin-copy-live-stats");
    if (bCopyStats) {
      bCopyStats.addEventListener("click", function () {
        var txt = window.__thLastLiveStatsText || "";
        if (!txt) {
          announce("กรุณากดปุ่มโหลดสถิติผู้เล่นสดก่อนคัดลอกครับ", "polite");
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            announce("คัดลอกสรุปสถิติผู้เล่นสดเรียบร้อยแล้ว", "polite");
          }).catch(function () {
            announce("คัดลอกไม่สำเร็จ กรุณาอ่านจากรายการบนหน้าจอครับ", "polite");
          });
        }
      });
    }

    var bHealthRefresh = el("btn-admin-refresh-health");
    if (bHealthRefresh) {
      bHealthRefresh.addEventListener("click", function () {
        loadSystemHealthDashboard({ interactive: false, triggerEl: bHealthRefresh });
      });
    }

    var bHealthCopy = el("btn-admin-copy-health");
    if (bHealthCopy) {
      bHealthCopy.addEventListener("click", function () {
        var txt = window.__thLastHealthSummaryText || "";
        if (!txt) {
          announce("กรุณากดปุ่มรีเฟรชสถานะสุขภาพระบบก่อนคัดลอกครับ", "polite");
          restoreButtonFocusSafe(bHealthCopy);
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            announce("คัดลอกสรุปสถานะสุขภาพระบบแบบไม่เปิดเผยข้อมูลส่วนตัวเรียบร้อยแล้ว", "polite");
            restoreButtonFocusSafe(bHealthCopy);
          }).catch(function () {
            announce("คัดลอกไม่สำเร็จ กรุณาอ่านจากรายการบนหน้าจอครับ", "polite");
            restoreButtonFocusSafe(bHealthCopy);
          });
        }
      });
    }

    var bVpsHealth = el("btn-admin-load-vps-health");
    if (bVpsHealth) {
      bVpsHealth.addEventListener("click", function () {
        loadVpsHealthStatus({ triggerEl: bVpsHealth });
      });
    }

    var bVpsHealthCopy = el("btn-admin-copy-vps-health");
    if (bVpsHealthCopy) {
      bVpsHealthCopy.addEventListener("click", function () {
        var txt = window.__thLastVpsHealthText || "";
        if (!txt) {
          announce("กรุณากดปุ่มตรวจสอบสถานะเซิร์ฟเวอร์ VPS ก่อนคัดลอกครับ", "polite");
          restoreButtonFocusSafe(bVpsHealthCopy);
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            announce("คัดลอกสรุปสถานะเซิร์ฟเวอร์ VPS เรียบร้อยแล้ว", "polite");
            restoreButtonFocusSafe(bVpsHealthCopy);
          }).catch(function () {
            announce("คัดลอกไม่สำเร็จ กรุณาอ่านจากรายการบนหน้าจอครับ", "polite");
            restoreButtonFocusSafe(bVpsHealthCopy);
          });
        }
      });
    }

    var bMod = el("btn-admin-load-mod-reports");
    if (bMod) bMod.addEventListener("click", loadModerationReports);

    var bCloudBugs = el("btn-admin-load-bugs-v2");
    if (bCloudBugs) bCloudBugs.addEventListener("click", loadCloudBugReportsSafe);

    var bVpsOverview = el("btn-admin-load-vps-overview");
    if (bVpsOverview) {
      bVpsOverview.addEventListener("click", function () {
        loadVpsAdminOverview({ triggerEl: bVpsOverview });
      });
    }

    var bVpsBroadcast = el("btn-admin-vps-broadcast");
    if (bVpsBroadcast) {
      bVpsBroadcast.addEventListener("click", function () {
        var inp = el("admin-vps-broadcast-input");
        var sev = el("admin-vps-broadcast-severity");
        sendVpsLiveBroadcast(inp ? inp.value : "", sev ? sev.value : "info").then(function (r) {
          if (r && r.ok && inp) inp.value = "";
        });
      });
    }

    var bCreateRedeem = el("btn-admin-create-redeem");
    if (bCreateRedeem) {
      bCreateRedeem.addEventListener("click", function () {
        var cInp = el("admin-redeem-code-input");
        var tInp = el("admin-redeem-title-input");
        var typeSel = el("admin-redeem-type-select");
        var gInp = el("admin-redeem-gold-input");
        var iInp = el("admin-redeem-item-input");
        var mInp = el("admin-redeem-max-uses");
        var rawItem = iInp ? String(iInp.value || "").trim() : "";
        createVpsRedeemCode({
          code: cInp ? cInp.value : "",
          title: tInp ? tInp.value : "",
          rewardType: typeSel ? typeSel.value : "sponsor_cosmetic",
          rewardValue: tInp ? tInp.value : "",
          rewardGold: gInp ? Number(gInp.value || 0) : 0,
          itemId: rawItem ? ("cosmetic_" + rawItem.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 32)) : "",
          itemName: rawItem,
          maxUses: mInp ? Number(mInp.value || 100) : 100
        }).then(function (r) {
          if (r && r.ok) {
            if (cInp) cInp.value = "";
            if (tInp) tInp.value = "";
            if (iInp) iInp.value = "";
          }
        });
      });
    }

    var bSelfCheck = el("btn-admin-self-check");
    if (bSelfCheck) {
      bSelfCheck.addEventListener("click", function () {
        runAdminSelfCheck({ triggerEl: bSelfCheck });
      });
    }

    var bBackupNow = el("btn-admin-backup-now");
    if (bBackupNow) {
      bBackupNow.addEventListener("click", function () {
        triggerAdminBackup({ triggerEl: bBackupNow });
      });
    }

    var bSmtpTest = el("btn-admin-smtp-test");
    if (bSmtpTest) {
      bSmtpTest.addEventListener("click", function () {
        var inp = el("admin-smtp-test-email");
        testAdminSmtp(inp ? inp.value : "", { triggerEl: bSmtpTest });
      });
    }

    var bLoadPlayers = el("btn-admin-load-players");
    if (bLoadPlayers) {
      bLoadPlayers.addEventListener("click", function () {
        var searchInp = el("admin-players-search");
        loadAdminPlayers(searchInp ? searchInp.value : "", { triggerEl: bLoadPlayers });
      });
    }

    var playersSearchInp = el("admin-players-search");
    if (playersSearchInp) {
      playersSearchInp.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          loadAdminPlayers(playersSearchInp.value, { triggerEl: bLoadPlayers || playersSearchInp });
        }
      });
    }

    var bConfirmOk = el("btn-admin-players-confirm-ok");
    if (bConfirmOk) {
      bConfirmOk.addEventListener("click", function () {
        if (!pendingPlayerAction) {
          closePlayerActionConfirm(false);
          return;
        }
        var reasonInp = el("admin-players-action-reason");
        executeAdminPlayerAction(
          pendingPlayerAction.uid,
          pendingPlayerAction.action,
          reasonInp ? reasonInp.value : ""
        );
      });
    }

    var bConfirmCancel = el("btn-admin-players-confirm-cancel");
    if (bConfirmCancel) {
      bConfirmCancel.addEventListener("click", function () {
        announce("ยกเลิกการดำเนินการกับผู้เล่นแล้วครับ", "polite");
        closePlayerActionConfirm(true);
      });
    }

    var bLoadLogs = el("btn-admin-load-logs");
    if (bLoadLogs) {
      bLoadLogs.addEventListener("click", function () {
        loadAdminLogs(50, { triggerEl: bLoadLogs });
      });
    }
  }

  window.TH_ADMIN_DASHBOARD = {
    loadLiveStats: loadLiveStats,
    loadSystemHealthDashboard: loadSystemHealthDashboard,
    loadVpsHealthStatus: loadVpsHealthStatus,
    loadVpsAdminOverview: loadVpsAdminOverview,
    sendVpsLiveBroadcast: sendVpsLiveBroadcast,
    createVpsRedeemCode: createVpsRedeemCode,
    runAdminSelfCheck: runAdminSelfCheck,
    triggerAdminBackup: triggerAdminBackup,
    testAdminSmtp: testAdminSmtp,
    loadAdminPlayers: loadAdminPlayers,
    openPlayerActionConfirm: openPlayerActionConfirm,
    executeAdminPlayerAction: executeAdminPlayerAction,
    loadAdminLogs: loadAdminLogs,
    aggregatePresenceHealthSafe: aggregatePresenceHealthSafe,
    loadModerationReports: loadModerationReports,
    loadCloudBugReports: loadCloudBugReportsSafe
  };

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("DOMContentLoaded", bindEvents);
  }

  // ===== v19.1.0 ADMIN SECURITY, CHAT MODERATION, BAN/MUTE & AUDIT LOG =====
  function fbAdminWrite(method, path, payload, isRetry) {
    return getFreshAdminToken(!!isRetry).then(function (tok) {
      if (!tok) return Promise.reject(new Error("กรุณาเข้าสู่ระบบบัญชี Google ผู้ดูแลก่อนใช้งานคำสั่งแอดมินครับ"));
      var url = FB_BASE + "/" + path + ".json?auth=" + encodeURIComponent(tok);
      var opts = { method: method, headers: { "Content-Type": "application/json" } };
      if (payload !== undefined && method !== "DELETE") opts.body = JSON.stringify(payload);
      return fetch(url, opts).then(function (r) {
        if (!r.ok) {
          if (!isRetry && (r.status === 400 || r.status === 401)) {
            return fbAdminWrite(method, path, payload, true);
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

  function logAdminAction(action, target, reason) {
    var entry = {
      action: String(action || "mod").slice(0, 40),
      target: String(target || "-").slice(0, 80),
      reason: String(reason || "-").slice(0, 180),
      ts: Date.now()
    };
    return fbAdminWrite("POST", "admin_audit_log", entry).catch(function () { return null; });
  }

  function banUserUid(uid, reason) {
    var cleanUid = String(uid || "").trim();
    if (!cleanUid || cleanUid === "rlruYYwU5ZMJiVQYBv61oT87wPo1") {
      return Promise.reject(new Error("ไม่สามารถแบนบัญชีผู้ดูแลสูงสุดหรือรหัสที่ว่างได้ครับ"));
    }
    var rec = { uid: cleanUid, reason: String(reason || "ละเมิดกติกาชุมชน").slice(0, 160), ts: Date.now() };
    return fbAdminWrite("PUT", "banned_users/" + encodeURIComponent(cleanUid), rec).then(function () {
      return logAdminAction("ban_user", cleanUid, rec.reason);
    }).then(function () {
      announce("แบนรหัสผู้เล่น " + cleanUid + " เรียบร้อยแล้ว และบันทึกในประวัติแอดมินแล้วครับ", "assertive");
      return { ok: true, uid: cleanUid };
    });
  }

  function unbanUserUid(uid) {
    var cleanUid = String(uid || "").trim();
    if (!cleanUid) return Promise.reject(new Error("กรุณาระบุรหัสผู้เล่นที่ต้องการปลดแบนครับ"));
    return fbAdminWrite("DELETE", "banned_users/" + encodeURIComponent(cleanUid)).then(function () {
      return logAdminAction("unban_user", cleanUid, "ปลดแบนโดยผู้ดูแล");
    }).then(function () {
      announce("ปลดแบนรหัสผู้เล่น " + cleanUid + " เรียบร้อยแล้วครับ", "polite");
      return { ok: true, uid: cleanUid };
    });
  }

  function muteUserUid(uid, minutes, reason) {
    var cleanUid = String(uid || "").trim();
    if (!cleanUid || cleanUid === "rlruYYwU5ZMJiVQYBv61oT87wPo1") {
      return Promise.reject(new Error("ไม่สามารถปิดเสียงผู้ดูแลสูงสุดหรือรหัสที่ว่างได้ครับ"));
    }
    var mins = Math.max(1, Math.min(10080, Number(minutes) || 30));
    var rec = {
      uid: cleanUid,
      untilTs: Date.now() + mins * 60000,
      reason: String(reason || "ส่งข้อความรบกวนในแชท").slice(0, 160),
      ts: Date.now()
    };
    return fbAdminWrite("PUT", "muted_users/" + encodeURIComponent(cleanUid), rec).then(function () {
      return logAdminAction("mute_user", cleanUid, mins + " นาที: " + rec.reason);
    }).then(function () {
      announce("ปิดเสียงแชทผู้เล่น " + cleanUid + " เป็นเวลา " + mins + " นาทีแล้วครับ", "assertive");
      return { ok: true, uid: cleanUid, untilTs: rec.untilTs };
    });
  }

  function deleteChatMessage(msgId) {
    var cleanId = String(msgId || "").trim();
    if (!cleanId) return Promise.reject(new Error("กรุณาระบุรหัสข้อความที่ต้องการลบครับ"));
    return fbAdminWrite("DELETE", "free_table/" + encodeURIComponent(cleanId)).then(function () {
      return logAdminAction("delete_chat", cleanId, "ลบข้อความไม่เหมาะสมออกจากลานหมู่บ้าน");
    }).then(function () {
      announce("ลบข้อความรหัส " + cleanId + " ออกจากห้องแชทแล้วครับ", "polite");
      return { ok: true, msgId: cleanId };
    });
  }

  function sendServerBroadcast(message) {
    var txt = String(message || "").trim().slice(0, 240);
    if (!txt) return Promise.reject(new Error("กรุณาพิมพ์ข้อความประกาศก่อนส่งครับ"));
    sendVpsLiveBroadcast(txt, "info").catch(function () {});
    return fbAdminWrite("PUT", "admin_broadcast", { message: txt, ts: Date.now(), version: "31.3.0" }).then(function () {
      return logAdminAction("broadcast", "all_players", txt);
    }).then(function () {
      announce("ส่งประกาศด่วนถึงผู้เล่นทั้งเซิร์ฟเวอร์เรียบร้อยแล้วครับ", "assertive");
      return { ok: true, message: txt };
    });
  }

  function loadAdminAuditLog() {
    return fbFetch("admin_audit_log", true).then(function (data) {
      if (!data || typeof data !== "object") return [];
      return Object.keys(data).map(function (k) {
        return Object.assign({ id: k }, data[k]);
      }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    });
  }

  window.ThaiHistoryAdminMod = {
    VERSION: "19.1.0",
    banUserUid: banUserUid,
    unbanUserUid: unbanUserUid,
    muteUserUid: muteUserUid,
    deleteChatMessage: deleteChatMessage,
    sendServerBroadcast: sendServerBroadcast,
    loadAdminAuditLog: loadAdminAuditLog
  };

})();
