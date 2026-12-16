/* THAI HISTORY – LIFE THROUGH TIME (v11.0 Modular Online Platform Engine)
 * On-Demand Firebase Realtime Database Engine (32 Online Systems)
 * Roles: Player Hub | Teacher Classroom Suite | Admin LiveOps
 * Accessibility First: VoiceOver / TalkBack / NVDA Linear Output
 */
(function () {
  "use strict";

  var FB_BASE = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var CURRENT_APP_VERSION = "11.4";
  var BAD_WORDS = ["ควย", "เย็ด", "เหี้ย", "สัส", "มึง", "กู", "fuck", "shit", "bitch"];

  function getEl(id) { return document.getElementById(id); }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cleanText(str, maxLen) {
    var s = String(str || "").trim();
    BAD_WORDS.forEach(function (w) {
      var re = new RegExp(w, "gi");
      s = s.replace(re, "***");
    });
    if (maxLen && s.length > maxLen) s = s.slice(0, maxLen);
    return s;
  }

  function announceSR(msg) {
    var live = getEl("sr-live-region") || getEl("live-status") || getEl("sr-announcer");
    if (live) {
      live.textContent = "";
      setTimeout(function () { live.textContent = msg; }, 30);
    }
  }

  function getAdminKey() {
    var inp = getEl("input-admin-server-key");
    if (inp && inp.value.trim()) return inp.value.trim();
    try { return localStorage.getItem("th_admin_server_key_v1") || ""; } catch (e) { return ""; }
  }

  function getPlayerAlias() {
    var inp = getEl("online-player-alias") || getEl("input-leaderboard-alias");
    if (inp && inp.value.trim()) {
      var v = cleanText(inp.value, 24);
      try { localStorage.setItem("th_online_alias_v1", v); } catch (e) {}
      return v;
    }
    try { return localStorage.getItem("th_online_alias_v1") || "นักเดินทางนิรนาม"; } catch (e) { return "นักเดินทางนิรนาม"; }
  }

  function getClientId() {
    try {
      var cid = localStorage.getItem("th_online_cid_v1");
      if (!cid) {
        cid = "p_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
        localStorage.setItem("th_online_cid_v1", cid);
      }
      return cid;
    } catch (e) {
      return "p_guest_" + Date.now().toString(36);
    }
  }

  function fbGet(path) {
    return fetch(FB_BASE + "/" + path + ".json?t=" + Date.now())
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
  }

  function fbPut(path, data) {
    return fetch(FB_BASE + "/" + path + ".json", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function fbPost(path, data) {
    return fetch(FB_BASE + "/" + path + ".json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function fbDelete(path) {
    return fetch(FB_BASE + "/" + path + ".json", { method: "DELETE" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
  }

  function bindClick(id, fn) {
    var el = getEl(id);
    if (el) el.addEventListener("click", fn);
  }

  // =========================================================================
  // 1-5. LIVE STATUS BAR, PRESENCE, VERSION CHECK, STATS & CO-OP MILESTONE
  // =========================================================================
  function updateServerStatusAndPresence() {
    var statusEl = getEl("online-server-status");
    var presenceEl = getEl("online-presence-count");
    var statsEl = getEl("online-community-stats-line");
    var coopEl = getEl("online-coop-milestone-line");
    var verEl = getEl("online-version-notifier");
    var t0 = Date.now();

    fbGet("platform_meta").then(function (meta) {
      var ping = Date.now() - t0;
      if (statusEl) {
        statusEl.textContent = "ระบบออนไลน์: พร้อมใช้งาน";
      }
      if (meta && meta.latestVersion && String(meta.latestVersion) !== CURRENT_APP_VERSION && verEl) {
        verEl.classList.remove("hidden");
        verEl.textContent = "มีเวอร์ชันใหม่ v" + meta.latestVersion + " พร้อมใช้งานแล้ว! กรุณารีเฟรชหน้าเว็บเพื่อรับอัปเดตล่าสุด";
      }
      if (meta && meta.maintenanceMode && !getAdminKey()) {
        var b = getEl("global-broadcast-banner");
        var bt = getEl("global-broadcast-text");
        if (b && bt) {
          b.classList.remove("hidden");
          bt.textContent = "ระบบอยู่ในโหมดปรับปรุงชั่วคราวโดยผู้ดูแลระบบ: " + (meta.maintenanceMsg || "กำลังอัปเดตข้อมูล");
        }
      }
      if (meta && meta.breakingEvent) {
        var evBox = getEl("online-breaking-event-box");
        if (evBox) evBox.textContent = "ข่าวด่วนประวัติศาสตร์จากผู้ดูแล: " + meta.breakingEvent;
      }
    }).catch(function () {
      if (statusEl) statusEl.textContent = "ระบบออนไลน์: โหมดออฟไลน์ (เล่นคนเดียวได้ปกติ)";
    });

    // Heartbeat Presence
    var cid = getClientId();
    fbPut("presence/" + cid, { alias: getPlayerAlias(), ts: Date.now() }).catch(function () {});
    fbGet("presence").then(function (data) {
      var count = 0;
      var now = Date.now();
      if (data && typeof data === "object") {
        Object.keys(data).forEach(function (k) {
          if (data[k] && now - (data[k].ts || 0) < 300000) count++;
        });
      }
      if (presenceEl) presenceEl.textContent = "ผู้เล่นออนไลน์ขณะนี้: " + Math.max(1, count) + " คน";
    }).catch(function () {
      if (presenceEl) presenceEl.textContent = "ผู้เล่นออนไลน์ขณะนี้: โหมดออฟไลน์";
    });

    // Community Stats & Co-op Milestone
    fbGet("community_stats").then(function (st) {
      st = st || {};
      var totalPlays = st.totalPlays || 0;
      var coopPoints = st.coopPoints || 0;
      var goal = 10000;
      var pct = Math.min(100, Math.round((coopPoints / goal) * 100));
      if (statsEl) {
        statsEl.textContent = "สถิติรวมทั้งเซิร์ฟเวอร์: เล่นไปแล้ว " + totalPlays + " รอบ | ยุคยอดนิยม: " + (st.topEra || "สมัยอยุธยา") + " | ประเทศยอดฮิต: " + (st.topCountry || "ประเทศไทย");
      }
      if (coopEl) {
        coopEl.textContent = "ภารกิจร่วมมือทั้งเซิร์ฟเวอร์ (Global Co-op): " + coopPoints + " / " + goal + " คะแนน (" + pct + "%) — ครบ 100% ปลดล็อกฉายามหาปราชญ์ร่วมกัน!";
      }
    }).catch(function () {});
  }

  function incrementCommunityStat(pointsAdd, eraName) {
    fbGet("community_stats").then(function (st) {
      st = st || { totalPlays: 0, coopPoints: 0 };
      st.totalPlays = (st.totalPlays || 0) + 1;
      st.coopPoints = (st.coopPoints || 0) + (pointsAdd || 10);
      if (eraName) st.topEra = eraName;
      return fbPut("community_stats", st);
    }).catch(function () {});
  }

  // =========================================================================
  // 6-10. LIVE ARENA: QUIZ BATTLE, 1v1 DUEL, GUILD WAR, SEASON & SPEEDRUN
  // =========================================================================
  var localLiveQuizRooms = {};
  var localLiveQuizScores = {};

  function sanitizeRoomKey(raw) {
    var clean = String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    return clean || "CLASS-01";
  }

  function renderQuizIntoBox(box, q) {
    if (!q || !q.active || !q.question) {
      box.innerHTML = "<p>ยังไม่มีโจทย์ที่เปิดรับคำตอบในห้องนี้ (ตรวจสอบรหัสห้องเรียนกับครู หรือรอครูปล่อยโจทย์ข้อใหม่ครับ)</p>";
      return;
    }
    var roomLabel = q.roomCode || "CLASS-01";
    var html = "<p><strong>ห้องเรียน (" + escapeHtml(roomLabel) + "):</strong> " + escapeHtml(q.question) + "</p>";
    html += '<div id="live-quiz-opts" class="btn-group" style="flex-direction:column; align-items:stretch;"></div>';
    html += '<p id="live-quiz-feedback" aria-live="polite" style="font-weight:700; margin-top:8px;"></p>';
    box.innerHTML = html;
    var optsDiv = getEl("live-quiz-opts");
    (q.options || []).forEach(function (optText, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-block";
      b.textContent = (idx + 1) + ". " + optText;
      b.addEventListener("click", function () {
        var isRight = (idx === Number(q.correctIndex));
        var score = isRight ? 100 : 20;
        var fb = getEl("live-quiz-feedback");
        var alias = getPlayerAlias();
        var scoreKey = getClientId() + "_" + sanitizeRoomKey(roomLabel);
        var rec = {
          alias: alias,
          roomCode: roomLabel,
          score: score,
          correct: isRight,
          ts: Date.now()
        };
        localLiveQuizScores[scoreKey] = rec;
        fbPut("live_quiz_scores/" + scoreKey, rec).catch(function () {});
        incrementCommunityStat(score);
        if (fb) fb.textContent = isRight ? "ตอบถูกต้อง! ส่งคะแนน +100 เข้าห้อง " + roomLabel + " เรียบร้อยแล้ว" : "ยังไม่ตรงเฉลย แต่ได้รับ +20 คะแนนความพยายามและส่งเข้าห้อง " + roomLabel + " แล้ว";
        announceSR(fb ? fb.textContent : "ส่งคำตอบแล้ว");
      });
      optsDiv.appendChild(b);
    });
  }

  function loadLiveQuizBattle() {
    var box = getEl("online-live-quiz-box");
    if (!box) return;
    var stuRoomInp = getEl("input-student-quiz-room");
    var typedRoom = stuRoomInp ? stuRoomInp.value.trim() : "";
    box.innerHTML = "<p>กำลังตรวจสอบโจทย์ของห้องเรียน...</p>";

    if (typedRoom) {
      var rk = sanitizeRoomKey(typedRoom);
      if (localLiveQuizRooms[rk]) {
        renderQuizIntoBox(box, localLiveQuizRooms[rk]);
        return;
      }
      fbGet("live_quiz/rooms/" + rk).then(function (q) {
        renderQuizIntoBox(box, q || localLiveQuizRooms[rk] || null);
      }).catch(function () {
        renderQuizIntoBox(box, localLiveQuizRooms[rk] || null);
      });
      return;
    }

    fbGet("live_quiz").then(function (data) {
      if (data && data.rooms && typeof data.rooms === "object") {
        var activeList = Object.keys(data.rooms).map(function (k) { return data.rooms[k]; }).filter(function (x) { return x && x.active && x.question; });
        if (activeList.length) {
          activeList.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
          renderQuizIntoBox(box, activeList[0]);
          return;
        }
      }
      if (data && data.active && data.question) {
        renderQuizIntoBox(box, data);
        return;
      }
      var localActive = Object.keys(localLiveQuizRooms).map(function (k) { return localLiveQuizRooms[k]; }).filter(function (x) { return x && x.active; });
      renderQuizIntoBox(box, localActive.length ? localActive[localActive.length - 1] : null);
    }).catch(function () {
      var localActive = Object.keys(localLiveQuizRooms).map(function (k) { return localLiveQuizRooms[k]; }).filter(function (x) { return x && x.active; });
      renderQuizIntoBox(box, localActive.length ? localActive[localActive.length - 1] : null);
    });
  }

  function createOrJoinDuel(isCreate) {
    var codeInp = getEl("input-duel-code");
    var st = getEl("online-duel-status");
    var code = isCreate ? String(Math.floor(1000 + Math.random() * 9000)) : (codeInp ? codeInp.value.trim() : "");
    if (!code) {
      if (st) st.textContent = "กรุณากรอกรหัสห้องดวล 4 หลักก่อนนะครับ";
      return;
    }
    if (codeInp) codeInp.value = code;
    var alias = getPlayerAlias();
    if (isCreate) {
      fbPut("duels/" + code, {
        host: alias,
        hostScore: 0,
        guest: "",
        guestScore: 0,
        q: "พระมหากษัตริย์พระองค์ใดทรงประดิษฐ์ลายสือไทยในปี พ.ศ. 1826?",
        opts: ["พ่อขุนศรีอินทราทิตย์", "พ่อขุนรามคำแหงมหาราช", "พระมหาธรรมราชาที่ 1 (ลิไทย)"],
        ans: 1,
        ts: Date.now()
      }).then(function () {
        if (st) st.textContent = "สร้างห้องดวล 1v1 สำเร็จ! รหัสห้องคือ " + code + " บอกรหัสนี้ให้เพื่อนกรอกเพื่อเข้าดวลได้เลยครับ";
        announceSR("สร้างห้องดวลสำเร็จ รหัสห้อง " + code);
      }).catch(function () {
        if (st) st.textContent = "สร้างห้องดวลไม่สำเร็จ ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต";
      });
    } else {
      fbGet("duels/" + code).then(function (room) {
        if (!room) {
          if (st) st.textContent = "ไม่พบห้องดวลรหัส " + code;
          return;
        }
        room.guest = alias;
        fbPut("duels/" + code, room).catch(function () {});
        if (st) {
          st.innerHTML = "<p>เข้าห้องดวลกับ <strong>" + escapeHtml(room.host) + "</strong> แล้ว! คำถาม: " + escapeHtml(room.q) + "</p>" +
            '<div id="duel-opts" class="btn-group" style="flex-direction:column; align-items:stretch;"></div>';
          var dOpts = getEl("duel-opts");
          (room.opts || []).forEach(function (o, i) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-block";
            btn.textContent = (i + 1) + ". " + o;
            btn.addEventListener("click", function () {
              var pts = i === room.ans ? 100 : 10;
              room.guestScore = pts;
              fbPut("duels/" + code, room).catch(function () {});
              st.textContent = (i === room.ans ? "ตอบถูกชนะดวล! ได้ 100 คะแนน" : "ตอบผิด ได้ 10 คะแนน") + " (บันทึกผลลงห้อง " + code + " แล้ว)";
              announceSR(st.textContent);
            });
            dOpts.appendChild(btn);
          });
        }
      }).catch(function () {
        if (st) st.textContent = "เชื่อมต่อห้องดวลไม่สำเร็จ";
      });
    }
  }

  var GUILDS = [
    { id: "sukhothai", name: "สำนักสุโขทัย (สายปัญญาและอักษร)" },
    { id: "ayutthaya", name: "สำนักอยุธยา (สายการทูตและการค้า)" },
    { id: "thonburi", name: "สำนักธนบุรี (สายวีรชนและความกล้า)" },
    { id: "rattanakosin", name: "สำนักรัตนโกสินทร์ (สายปฏิรูปและนวัตกรรม)" }
  ];

  function loadGuildWar() {
    var listEl = getEl("online-guild-list");
    if (!listEl) return;
    fbGet("guilds").then(function (data) {
      data = data || {};
      var myGuild = "";
      try { myGuild = localStorage.getItem("th_my_guild_v1") || ""; } catch (e) {}
      var html = "";
      GUILDS.forEach(function (g) {
        var pts = Number(data[g.id] || 0);
        html += "<li><strong>" + escapeHtml(g.name) + ":</strong> " + pts + " คะแนนรวม" + (myGuild === g.id ? " (สำนักของคุณ)" : "") + "</li>";
      });
      listEl.innerHTML = html;
    }).catch(function () {
      listEl.innerHTML = "<li>ไม่สามารถโหลดคะแนนสำนักได้ในโหมดออฟไลน์</li>";
    });
  }

  function joinGuildAndContribute() {
    var sel = getEl("select-online-guild");
    var st = getEl("online-guild-status");
    if (!sel) return;
    var gid = sel.value;
    try { localStorage.setItem("th_my_guild_v1", gid); } catch (e) {}
    fbGet("guilds/" + gid).then(function (cur) {
      var next = Number(cur || 0) + 50;
      return fbPut("guilds/" + gid, next).then(function () {
        if (st) st.textContent = "เข้าสังกัดและบริจาค +50 แต้มให้สำนักเรียบร้อยแล้ว! (แต้มรวมสำนัก: " + next + ")";
        announceSR(st ? st.textContent : "บันทึกสังกัดสำนักแล้ว");
        loadGuildWar();
      });
    }).catch(function () {
      if (st) st.textContent = "บันทึกสังกัดในเครื่องแล้ว (รอซิงค์ออนไลน์เมื่อมีเน็ตและกฎ Firebase)";
    });
  }

  function loadทำเนียบความเร็วBoard() {
    var ul = getEl("online-speedrun-list");
    if (!ul) return;
    fbGet("speedruns").then(function (data) {
      if (!data) { ul.innerHTML = "<li>ยังไม่มีสถิติ ทำเนียบความเร็ว ลองส่งสถิติแรกของคุณเลย!</li>"; return; }
      var rows = Object.keys(data).map(function (k) { return data[k]; }).filter(Boolean);
      rows.sort(function (a, b) { return (a.seconds || 9999) - (b.seconds || 9999); });
      ul.innerHTML = rows.slice(0, 10).map(function (r, i) {
        return "<li>อันดับ " + (i + 1) + ": " + escapeHtml(r.alias) + " — " + Number(r.seconds || 0) + " วินาที (" + escapeHtml(r.mode || "โหมดหลัก") + ")</li>";
      }).join("");
    }).catch(function () {
      ul.innerHTML = "<li>โหลดกระดาน ทำเนียบความเร็ว ไม่สำเร็จ</li>";
    });
  }

  // =========================================================================
  // 11-15. SOCIAL: PLAYROOM FREE TABLE & DICE, LIVE POLL, WALL, PEER HELP, GLOSSARY
  // =========================================================================
  function loadFreeTableMessages() {
    var ul = getEl("online-table-messages");
    if (!ul) return;
    fbGet("free_table").then(function (data) {
      if (!data) { ul.innerHTML = "<li>โต๊ะสนทนาเสรีพร้อมแล้ว ลองทักทายหรือทอยลูกเต๋าประวัติศาสตร์ได้เลย!</li>"; return; }
      var rows = Object.keys(data).map(function (k) { var o = data[k]; o._id = k; return o; });
      rows.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      ul.innerHTML = rows.slice(0, 15).map(function (r) {
        return "<li><strong>" + escapeHtml(r.alias) + ":</strong> " + escapeHtml(r.text) + "</li>";
      }).join("");
    }).catch(function () {
      ul.innerHTML = "<li>ไม่สามารถโหลดโต๊ะสนทนาเสรีได้ในโหมดออฟไลน์</li>";
    });
  }

  function sendFreeTableMessage(customText) {
    var inp = getEl("input-table-msg");
    var txt = customText || (inp ? cleanText(inp.value, 180) : "");
    if (!txt) return;
    fbPost("free_table", { alias: getPlayerAlias(), text: txt, ts: Date.now() }).then(function () {
      if (inp && !customText) inp.value = "";
      loadFreeTableMessages();
      announceSR("ส่งข้อความขึ้นโต๊ะสนทนาเสรีแล้ว");
    }).catch(function () {
      announceSR("ส่งข้อความไม่สำเร็จ");
    });
  }

  function loadLivePoll() {
    var box = getEl("online-poll-box");
    if (!box) return;
    fbGet("live_poll").then(function (poll) {
      poll = poll || {
        question: "ถ้าคุณเป็นขุนนางสมัย ร.5 จะเลือกปฏิรูปด้านใดก่อน?",
        opts: ["การศึกษาและโรงเรียน", "การเลิกทาสและกฎหมาย", "รถไฟและโทรเลข"],
        votes: [0, 0, 0]
      };
      var votes = poll.votes || [0, 0, 0];
      var total = votes.reduce(function (a, b) { return a + Number(b || 0); }, 0);
      var html = "<p><strong>ประเด็นโหวตสด:</strong> " + escapeHtml(poll.question) + " (โหวตรวม " + total + " เสียง)</p>";
      html += '<div id="live-poll-btns" class="btn-group" style="flex-direction:column; align-items:stretch;"></div>';
      box.innerHTML = html;
      var btns = getEl("live-poll-btns");
      (poll.opts || []).forEach(function (label, idx) {
        var cnt = Number(votes[idx] || 0);
        var pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-block";
        b.textContent = (idx + 1) + ". " + label + " — " + pct + "% (" + cnt + " เสียง)";
        b.addEventListener("click", function () {
          votes[idx] = cnt + 1;
          poll.votes = votes;
          fbPut("live_poll", poll).then(function () {
            announceSR("โหวต " + label + " เรียบร้อยแล้ว");
            loadLivePoll();
          }).catch(function () {
            announceSR("โหวตไม่สำเร็จ");
          });
        });
        btns.appendChild(b);
      });
    }).catch(function () {
      box.innerHTML = "<p>โหลดโพลล์สดไม่สำเร็จ</p>";
    });
  }

  function submitWallOrGlossary(nodeName, inputId, statusId, label) {
    var inp = getEl(inputId);
    var st = getEl(statusId);
    var txt = inp ? cleanText(inp.value, 240) : "";
    if (!txt) {
      if (st) st.textContent = "กรุณาพิมพ์ข้อความก่อนส่งนะครับ";
      return;
    }
    fbPost(nodeName, { alias: getPlayerAlias(), text: txt, approved: false, ts: Date.now() }).then(function () {
      if (inp) inp.value = "";
      if (st) st.textContent = "ส่ง" + label + "เข้าสู่เซิร์ฟเวอร์เรียบร้อยแล้ว!";
      announceSR("ส่ง" + label + "เรียบร้อยแล้ว");
    }).catch(function () {
      if (st) st.textContent = "ส่งไม่สำเร็จ ตรวจสอบการเชื่อมต่อ";
    });
  }

  // =========================================================================
  // 16-20. CLOUD SAVE 6-DIGIT, RELIC TRADE, PROFILE, DAILY STREAK, SEASONAL
  // =========================================================================
  function cloudSaveUpload() {
    var st = getEl("online-cloud-status");
    var code = String(Math.floor(100000 + Math.random() * 900000));
    var payload = {
      alias: getPlayerAlias(),
      passport: localStorage.getItem("th_world_passport_v10") || "{}",
      relics: localStorage.getItem("th_time_relics_v1") || "[]",
      endings: localStorage.getItem("th_unlocked_endings_v1") || "[]",
      guild: localStorage.getItem("th_my_guild_v1") || "",
      ts: Date.now()
    };
    fbPut("cloud_saves/" + code, payload).then(function () {
      var inp = getEl("input-cloud-code");
      if (inp) inp.value = code;
      if (st) st.textContent = "บันทึกเซฟขึ้นคลาวด์สำเร็จ! รหัส 6 หลักของคุณคือ: " + code + " (นำไปกรอกบนเครื่องอื่นได้เลย)";
      announceSR("บันทึกเซฟขึ้นคลาวด์สำเร็จ รหัสหกหลักคือ " + code.split("").join(" "));
    }).catch(function () {
      if (st) st.textContent = "บันทึกคลาวด์ไม่สำเร็จ ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต";
    });
  }

  function cloudSaveDownload() {
    var inp = getEl("input-cloud-code");
    var st = getEl("online-cloud-status");
    var code = inp ? inp.value.trim() : "";
    if (!/^\d{6}$/.test(code)) {
      if (st) st.textContent = "กรุณากรอกรหัสคลาวด์ 6 หลักให้ครบนะครับ";
      return;
    }
    fbGet("cloud_saves/" + code).then(function (data) {
      if (!data) {
        if (st) st.textContent = "ไม่พบข้อมูลเซฟสำหรับรหัส " + code;
        return;
      }
      try {
        if (data.passport) localStorage.setItem("th_world_passport_v10", data.passport);
        if (data.relics) localStorage.setItem("th_time_relics_v1", data.relics);
        if (data.endings) localStorage.setItem("th_unlocked_endings_v1", data.endings);
        if (data.guild) localStorage.setItem("th_my_guild_v1", data.guild);
      } catch (e) {}
      if (st) st.textContent = "ดึงเซฟของ " + (data.alias || "นักเดินทาง") + " จากคลาวด์สำเร็จแล้ว!";
      announceSR("ดึงข้อมูลเซฟจากคลาวด์สำเร็จแล้ว");
    }).catch(function () {
      if (st) st.textContent = "ดึงข้อมูลคลาวด์ไม่สำเร็จ";
    });
  }

  function createOrClaimRelicTrade(isCreate) {
    var inp = getEl("input-trade-code");
    var st = getEl("online-trade-status");
    if (isCreate) {
      var relics = [];
      try { relics = JSON.parse(localStorage.getItem("th_time_relics_v1") || "[]"); } catch (e) {}
      var offer = relics[0] || "relic-bailan";
      var code = "TR" + Math.floor(1000 + Math.random() * 9000);
      fbPut("relic_trades/" + code, { from: getPlayerAlias(), relicId: offer, ts: Date.now() }).then(function () {
        if (inp) inp.value = code;
        if (st) st.textContent = "สร้างรหัสแลกเปลี่ยนมรดกสำเร็จ: " + code + " ส่งรหัสนี้ให้เพื่อนกดรับได้เลย!";
        announceSR("สร้างรหัสแลกเปลี่ยนสำเร็จ " + code);
      }).catch(function () {
        if (st) st.textContent = "สร้างรหัสแลกเปลี่ยนไม่สำเร็จ";
      });
    } else {
      var codeIn = inp ? inp.value.trim().toUpperCase() : "";
      if (!codeIn) { if (st) st.textContent = "กรุณากรอกรหัสแลกเปลี่ยนก่อนนะครับ"; return; }
      fbGet("relic_trades/" + codeIn).then(function (tr) {
        if (!tr || !tr.relicId) { if (st) st.textContent = "ไม่พบรหัสแลกเปลี่ยน " + codeIn; return; }
        var list = [];
        try { list = JSON.parse(localStorage.getItem("th_time_relics_v1") || "[]"); } catch (e) {}
        if (list.indexOf(tr.relicId) === -1) {
          list.push(tr.relicId);
          try { localStorage.setItem("th_time_relics_v1", JSON.stringify(list)); } catch (e) {}
        }
        if (st) st.textContent = "รับมรดกข้ามยุคจาก " + tr.from + " (" + tr.relicId + ") เข้าคลังเรียบร้อยแล้ว!";
        announceSR("รับมรดกข้ามยุคเรียบร้อยแล้ว");
      }).catch(function () {
        if (st) st.textContent = "รับมรดกไม่สำเร็จ";
      });
    }
  }

  function claimDailyStreak() {
    var st = getEl("online-streak-status");
    var today = new Date().toISOString().slice(0, 10);
    var last = "";
    var streak = 0;
    try {
      last = localStorage.getItem("th_streak_last_v1") || "";
      streak = Number(localStorage.getItem("th_streak_count_v1") || 0);
    } catch (e) {}
    if (last === today) {
      if (st) st.textContent = "วันนี้คุณเช็กชื่อแล้ว (สตรีคสะสมต่อเนื่อง: " + streak + " วัน)";
      return;
    }
    streak = streak + 1;
    try {
      localStorage.setItem("th_streak_last_v1", today);
      localStorage.setItem("th_streak_count_v1", String(streak));
    } catch (e) {}
    incrementCommunityStat(25);
    if (st) st.textContent = "เช็กชื่อรายวันสำเร็จ! สตรีคสะสมต่อเนื่อง " + streak + " วัน (+25 คะแนนเข้าภารกิจรวมเซิร์ฟเวอร์)";
    announceSR(st ? st.textContent : "เช็กชื่อรายวันสำเร็จ");
  }

  // =========================================================================
  // 21-23. IN-GAME HOOKS: "WHAT OTHERS CHOSE" %, TELEMETRY, AUTO BUG REPORTER
  // =========================================================================
  function initInGameOnlineHooks() {
    // 23. Auto Bug & Error Reporter
    window.addEventListener("error", function (ev) {
      try {
        fbPost("bug_reports", {
          msg: String(ev.message || "Unknown error").slice(0, 200),
          src: String(ev.filename || "").slice(-60),
          line: ev.lineno || 0,
          ua: String(navigator.userAgent || "").slice(0, 100),
          ts: Date.now()
        }).catch(function () {});
      } catch (e) {}
    });

    // 21. "What Others Chose" % on choice click
    var choicesBox = getEl("choices-container");
    if (choicesBox) {
      choicesBox.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest("button[data-choice]") : null;
        if (!btn) return;
        var chIdx = btn.getAttribute("data-choice") || "1";
        var key = "choice_" + chIdx;
        fbGet("choice_stats/" + key).then(function (val) {
          var nextVal = Number(val || 0) + 1;
          fbPut("choice_stats/" + key, nextVal).catch(function () {});
          return fbGet("choice_stats").then(function (all) {
            all = all || {};
            var sum = 0;
            Object.keys(all).forEach(function (k) { sum += Number(all[k] || 0); });
            var pct = sum > 0 ? Math.round((nextVal / sum) * 100) : 100;
            var out = getEl("outcome-text");
            if (out && !out.textContent.includes("ผู้เล่นทั่วประเทศ")) {
              out.textContent += " [สถิติสดออนไลน์: ผู้เล่น " + pct + "% ทั่วประเทศเลือกตัวเลือกข้อนี้เช่นเดียวกับคุณ]";
            }
          });
        }).catch(function () {});
      });
    }
  }

  // =========================================================================
  // 24-28. TEACHER CLASSROOM LIVE SUITE (v11.4 Multi-School + Thai & Social)
  // =========================================================================
  var TEACHER_QUIZ_PRESETS = {
    soc_sukhothai: {
      q: "หลักฐานใดจัดเป็นหลักฐานชั้นต้นสมัยพ่อขุนรามคำแหงมหาราช?",
      o1: "ศิลาจารึกพ่อขุนรามคำแหง (หลักที่ 1)",
      o2: "หนังสือเรียนประวัติศาสตร์ไทยที่พิมพ์ พ.ศ. 2568",
      o3: "บทความสรุปประวัติศาสตร์บนอินเทอร์เน็ต",
      ans: "0"
    },
    soc_civics: {
      q: "หากพบการสร้างทางลาดคนพิการที่ชันเกินมาตรฐานและใช้งบไม่โปร่งใส พลเมืองที่ดีควรทำอย่างไร?",
      o1: "ปล่อยผ่านเพราะไม่ใช่เรื่องของตนเอง",
      o2: "บันทึกหลักฐานและแจ้งหน่วยงานตรวจสอบอย่างโปร่งใส",
      o3: "รับของกำนัลจากผู้รับเหมาเพื่อให้เรื่องเงียบ",
      ans: "1"
    },
    soc_econ: {
      q: "เมื่อสินค้าข้าวสารขาดตลาดแต่ผู้ซื้อต้องการมาก ราคาสินค้าจะเปลี่ยนแปลงอย่างไรตามหลักเศรษฐศาสตร์?",
      o1: "ราคาลดลงทันทีเพราะไม่มีคนซื้อ",
      o2: "ราคาคงที่เท่าเดิมเสมอ",
      o3: "ราคาปรับตัวสูงขึ้นตามแรงอุปสงค์ที่มากกว่าอุปทาน",
      ans: "2"
    },
    soc_geo: {
      q: "การแก้ปัญหาฝุ่น PM2.5 ในภาคเหนืออย่างยั่งยืนที่ต้นเหตุคือข้อใด?",
      o1: "ลดการเผาในที่โล่งและบริหารจัดการเศษวัสดุเกษตรอย่างเป็นระบบ",
      o2: "ตัดต้นไม้บนภูเขาออกทั้งหมด",
      o3: "จุดไฟเผาป่าในช่วงกลางคืนแทนกลางวัน",
      ans: "0"
    },
    thai_lit: {
      q: "แบบเรียนภาษาไทยเล่มแรกที่พระโหราธิบดีแต่งขึ้นในสมัยสมเด็จพระนารายณ์มหาราชคือเรื่องใด?",
      o1: "ไตรภูมิพระร่วง",
      o2: "จินดามณี",
      o3: "นิราศลอนดอน",
      ans: "1"
    },
    thai_vocab: {
      q: "คำกริยา 'กิน' สำหรับพระมหากษัตริย์และพระภิกษุสงฆ์ ข้อใดใช้ถูกต้องตามระดับภาษา?",
      o1: "พระมหากษัตริย์ใช้ 'เสวย' และพระภิกษุสงฆ์ใช้ 'ฉัน'",
      o2: "ใช้ 'ทรงเสวย' กับทั้งสองระดับ",
      o3: "ใช้ 'รับประทาน' กับพระมหากษัตริย์เท่านั้น",
      ans: "0"
    },
    thai_loan: {
      q: "กลุ่มคำราชาศัพท์ 'เสด็จ เสวย บังคม ดำเนิน' เป็นคำยืมจากภาษาใดเป็นหลัก?",
      o1: "ภาษาอังกฤษ",
      o2: "ภาษาจีน",
      o3: "ภาษาเขมร",
      ans: "2"
    },
    thai_poem: {
      q: "ในกาพย์ยานี 11 คำสุดท้ายของวรรคหน้า (5 คำ) จะส่งสัมผัสสระไปยังคำใดในวรรคหลัง (6 คำ)?",
      o1: "คำที่ 3 ของวรรคหลัง",
      o2: "คำสุดท้ายของบทถัดไปเท่านั้น",
      o3: "ไม่ต้องมีสัมผัสบังคับ",
      ans: "0"
    }
  };

  var TEACHER_THAI_GUIDES = {
    lit: "แผนสอน 50 นาที (ภาษาไทย-วรรณคดีคู่ยุค)\n- ขั้นนำ (10 นาที): เปิดหน้า 'บูรณาการภาษาไทยคู่ประวัติศาสตร์' แท็บที่ 1 ให้ผู้เรียนทายว่าวรรณคดีแต่ละเรื่องอยู่ในสมัยใด\n- ขั้นสอน (25 นาที): แบ่งกลุ่มเล่นด่านวรรณคดี 6 ยุค (ไตรภูมิฯ จินดามณี รามเกียรติ์ สุนทรภู่ ลิลิตตะเลงพ่าย ไกลบ้าน) แล้วอภิปรายบทบาทของวรรณคดีต่อราชสำนักและสังคม\n- ขั้นสรุป AAR (15 นาที): ครูยิงโจทย์สดแยกห้อง 1 ข้อ และให้ผู้เรียนสะท้อนว่าวรรณคดีช่วยรักษาประวัติศาสตร์ชาติอย่างไร\n- เกณฑ์ประเมิน 4 ระดับ (OBEC): ระดับ 4 เชื่อมโยงชื่อเรื่อง ผู้แต่ง รัชกาล และบทบาทต่อสังคมได้ถูกต้องครบถ้วน",
    vocab: "แผนสอน 50 นาที (ภาษาไทย-ราชาศัพท์ ระดับภาษา และสำนวน)\n- ขั้นนำ (10 นาที): ยกตัวอย่างคำที่มักใช้ผิด เช่น 'ทรงเสวย' หรือ 'ทรงบรรทม' ชวนนักเรียนช่วยกันจับผิด\n- ขั้นสอน (25 นาที): ให้นักเรียนเล่นแท็บที่ 2 'ราชาศัพท์ ระดับภาษา และสำนวนไทย' ครบ 5 สถานการณ์ ทั้งนักเรียนตาบอดและตาดีใช้เสียงอ่านร่วมกันได้ตามแนวทาง UDL 3.0\n- ขั้นสรุป AAR (15 นาที): ให้นักเรียนยกตัวอย่างสำนวนไทย 1 สำนวนที่นำไปปรับใช้ในชีวิตประจำวันได้จริง\n- เกณฑ์ประเมิน 4 ระดับ (OBEC): ระดับ 4 เลือกใช้ราชาศัพท์และระดับภาษาได้ถูกต้องตามกาลเทศะและอธิบายเหตุผลได้",
    loan: "แผนสอน 50 นาที (ภาษาไทย-นักสืบคำไทยแท้และคำยืมข้ามยุค)\n- ขั้นนำ (10 นาที): ถามนักเรียนว่าคำว่า 'ก๋วยเตี๋ยว' 'ธรรม' 'เสด็จ' 'คอมพิวเตอร์' มาจากชาติใดบ้าง\n- ขั้นสอน (25 นาที): เล่นแท็บที่ 3 'นักสืบคำไทยและคำยืมข้ามยุค' พร้อมเชื่อมโยงประวัติศาสตร์การค้าสำเภา ศาสนา และการทูตที่ทำให้เกิดคำยืมในแต่ละสมัย\n- ขั้นสรุป AAR (15 นาที): ครูเปิดห้องแข่งสดยิงคำถามแยกคำยืมและสรุปหลักสังเกตคำไทยแท้\n- เกณฑ์ประเมิน 4 ระดับ (OBEC): ระดับ 4 จำแนกที่มาของคำยืมและอธิบายบริบททางประวัติศาสตร์ได้ถูกต้อง",
    poem: "แผนสอน 50 นาที (ภาษาไทย-เสียงสัมผัสและฉันทลักษณ์แบบเข้าถึงได้ด้วยเสียง)\n- ขั้นนำ (10 นาที): อ่านออกเสียงกลอนสุภาพและกาพย์ยานี 11 ช้าๆ ให้นักเรียนจับจังหวะเสียงสัมผัสด้วยหู (เหมาะมากสำหรับห้องเรียนรวมที่มีนักเรียนตาบอด)\n- ขั้นสอน (25 นาที): เล่นแท็บที่ 4 'เสียงสัมผัสและฉันทลักษณ์' ฝึกจับคู่สัมผัสสระกลอนแปด กาพย์ยานี 11 และหลักเอกโทโคลงสี่สุภาพ\n- ขั้นสรุป AAR (15 นาที): ให้นักเรียนช่วยกันแต่งกลอนประวัติศาสตร์ไทยสั้นๆ คนละ 1 วรรคต่อกันในห้องเรียน\n- เกณฑ์ประเมิน 4 ระดับ (OBEC): ระดับ 4 ระบุตำแหน่งสัมผัสสระและสร้างสรรค์คำคล้องจองได้ถูกต้องไพเราะ"
  };

  function renderTeacherThaiGuide() {
    var sel = getEl("select-teacher-thai-topic");
    var box = getEl("teacher-thai-guide-content");
    if (!sel || !box) return;
    var txt = TEACHER_THAI_GUIDES[sel.value] || TEACHER_THAI_GUIDES.lit;
    box.textContent = txt;
  }

  function teacherGenerateRoomCode() {
    var inp = getEl("teacher-live-room-code");
    var st = getEl("teacher-live-status");
    var prefix = Math.random() < 0.5 ? "THAI" : "SOC";
    var num = Math.floor(100 + Math.random() * 900);
    var code = prefix + "-" + num;
    if (inp) inp.value = code;
    if (st) st.textContent = "สุ่มรหัสห้องเรียนใหม่เป็น " + code + " แล้วครับ (แยกอิสระจากโรงเรียนอื่น)";
    announceSR("สุ่มรหัสห้องเรียน " + code + " เรียบร้อยแล้ว");
  }

  function teacherCopyStudentGuide() {
    var inp = getEl("teacher-live-room-code");
    var st = getEl("teacher-live-status");
    var room = sanitizeRoomKey(inp ? inp.value : "CLASS-01");
    var msg = "คำสั่งเข้าห้องเรียนสดเกมประวัติศาสตร์ไทย: เปิดเว็บเกม -> กด 'ศูนย์กลางออนไลน์และห้องเล่นกลุ่ม' -> แท็บที่ 2 แข่งขันสด -> ใส่รหัสห้องเรียน: " + room + " -> กด 'ดึงโจทย์ของห้องเรียนนี้' ครับ";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).catch(function () {});
    }
    if (st) st.textContent = "คัดลอกวิธีเข้าเรียนแล้ว: " + msg;
    announceSR("คัดลอกรหัสห้องเรียน " + room + " ส่งให้นักเรียนเรียบร้อยแล้ว");
  }

  function teacherLoadPresetQuiz() {
    var sel = getEl("select-teacher-preset");
    var st = getEl("teacher-live-status");
    if (!sel) return;
    var p = TEACHER_QUIZ_PRESETS[sel.value];
    if (!p) return;
    if (getEl("teacher-live-question")) getEl("teacher-live-question").value = p.q;
    if (getEl("teacher-live-opt1")) getEl("teacher-live-opt1").value = p.o1;
    if (getEl("teacher-live-opt2")) getEl("teacher-live-opt2").value = p.o2;
    if (getEl("teacher-live-opt3")) getEl("teacher-live-opt3").value = p.o3;
    if (getEl("teacher-live-correct")) getEl("teacher-live-correct").value = p.ans;
    if (st) st.textContent = "โหลดโจทย์สำเร็จรูปลงช่องเรียบร้อยแล้ว กด 'ปล่อยโจทย์แข่งสดลงห้องเรียนนี้' ได้เลยครับ";
    announceSR("โหลดโจทย์ตัวอย่างลงช่องเรียบร้อยแล้ว");
  }

  function teacherPublishQuiz() {
    var roomInp = getEl("teacher-live-room-code");
    var qInp = getEl("teacher-live-question");
    var o1 = getEl("teacher-live-opt1");
    var o2 = getEl("teacher-live-opt2");
    var o3 = getEl("teacher-live-opt3");
    var ansSel = getEl("teacher-live-correct");
    var st = getEl("teacher-live-status");
    var room = sanitizeRoomKey(roomInp ? roomInp.value : "CLASS-01");
    if (roomInp) roomInp.value = room;
    var q = qInp ? cleanText(qInp.value, 240) : "";
    if (!q) {
      if (st) st.textContent = "กรุณาพิมพ์คำถามหรือกดโหลดโจทย์ตัวอย่างก่อนปล่อยโจทย์นะครับ";
      return;
    }
    var payload = {
      active: true,
      roomCode: room,
      question: q,
      options: [
        (o1 && o1.value.trim()) || "ตัวเลือก ก",
        (o2 && o2.value.trim()) || "ตัวเลือก ข",
        (o3 && o3.value.trim()) || "ตัวเลือก ค"
      ],
      correctIndex: ansSel ? Number(ansSel.value) : 0,
      ts: Date.now()
    };
    localLiveQuizRooms[room] = payload;
    fbPut("live_quiz/rooms/" + room, payload).then(function () {
      if (st) st.textContent = "ปล่อยโจทย์สดลงห้อง " + room + " สำเร็จแล้ว! (แยกห้องอิสระ ไม่ทับโรงเรียนอื่น)";
      announceSR("ปล่อยโจทย์สดลงห้อง " + room + " เรียบร้อยแล้ว");
    }).catch(function () {
      if (st) st.textContent = "บันทึกโจทย์ห้อง " + room + " ไว้ในเครื่องแล้ว (ตรวจสอบอินเทอร์เน็ตหากต้องการซิงก์ออนไลน์)";
    });
  }

  function teacherCloseQuiz() {
    var roomInp = getEl("teacher-live-room-code");
    var st = getEl("teacher-live-status");
    var room = sanitizeRoomKey(roomInp ? roomInp.value : "CLASS-01");
    var closedPayload = { active: false, roomCode: room, question: "", ts: Date.now() };
    localLiveQuizRooms[room] = closedPayload;
    fbPut("live_quiz/rooms/" + room, closedPayload).then(function () {
      if (st) st.textContent = "ปิดรับคำตอบห้อง " + room + " เรียบร้อยแล้วครับ";
      announceSR("ปิดรับคำตอบห้อง " + room + " แล้ว");
    }).catch(function () {
      if (st) st.textContent = "ปิดรับคำตอบห้อง " + room + " ในเครื่องแล้วครับ";
    });
  }

  function teacherExportCsv() {
    var st = getEl("teacher-live-status");
    var sumBox = getEl("teacher-class-summary");
    var roomInp = getEl("teacher-live-room-code");
    var targetRoom = sanitizeRoomKey(roomInp ? roomInp.value : "CLASS-01");

    function buildCsv(allData) {
      var rows = [];
      if (allData && typeof allData === "object") {
        Object.keys(allData).forEach(function (k) {
          var r = allData[k];
          if (r && sanitizeRoomKey(r.roomCode) === targetRoom) rows.push(r);
        });
      }
      Object.keys(localLiveQuizScores).forEach(function (k) {
        var r = localLiveQuizScores[k];
        if (r && sanitizeRoomKey(r.roomCode) === targetRoom && !rows.some(function (x) { return x.alias === r.alias && x.ts === r.ts; })) {
          rows.push(r);
        }
      });
      if (!rows.length) {
        if (st) st.textContent = "ยังไม่มีคะแนนนักเรียนในห้อง " + targetRoom + " ส่งเข้ามาครับ";
        if (sumBox) sumBox.classList.add("hidden");
        return;
      }
      var rightCount = rows.filter(function (r) { return !!r.correct; }).length;
      var pct = Math.round((rightCount / rows.length) * 100);
      if (sumBox) {
        sumBox.classList.remove("hidden");
        sumBox.textContent = "สรุปผลห้อง " + targetRoom + ": ส่งคำตอบ " + rows.length + " คน | ตอบถูก " + rightCount + " คน (" + pct + "%)";
      }
      var lines = ["ชื่อนักเรียน,ห้องเรียน,คะแนน,ผลการตอบ"];
      rows.forEach(function (r) {
        lines.push('"' + String(r.alias || "").replace(/"/g, '""') + '","' + String(r.roomCode || targetRoom) + '",' + Number(r.score || 0) + ',' + (r.correct ? "ถูก" : "ผิด"));
      });
      var csvText = lines.join("\n");
      var outArea = getEl("teacher-csv-output");
      if (outArea) {
        outArea.value = csvText;
        outArea.classList.remove("hidden");
      }
      if (st) st.textContent = "ดึงคะแนนเฉพาะห้อง " + targetRoom + " สำเร็จ (" + rows.length + " คน) กดคัดลอกหรือดาวน์โหลด CSV ได้เลยครับ";
      announceSR("ดึงรายงานคะแนนห้อง " + targetRoom + " จำนวน " + rows.length + " คน เรียบร้อยแล้ว");
    }

    fbGet("live_quiz_scores").then(buildCsv).catch(function () { buildCsv(null); });
  }

  function teacherCopyCsv() {
    var outArea = getEl("teacher-csv-output");
    var st = getEl("teacher-live-status");
    if (!outArea || !outArea.value.trim()) {
      if (st) st.textContent = "กรุณากด 'ดึงรายงานคะแนนเฉพาะห้องนี้' ก่อนกดคัดลอกนะครับ";
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(outArea.value).catch(function () {});
    }
    if (st) st.textContent = "คัดลอกตารางคะแนนลงคลิปบอร์ดเรียบร้อยแล้วครับ";
    announceSR("คัดลอกตารางคะแนนเรียบร้อยแล้ว");
  }

  function teacherDownloadCsv() {
    var outArea = getEl("teacher-csv-output");
    var st = getEl("teacher-live-status");
    var roomInp = getEl("teacher-live-room-code");
    var targetRoom = sanitizeRoomKey(roomInp ? roomInp.value : "CLASS-01");
    if (!outArea || !outArea.value.trim()) {
      if (st) st.textContent = "กรุณากด 'ดึงรายงานคะแนนเฉพาะห้องนี้' ก่อนดาวน์โหลดนะครับ";
      return;
    }
    try {
      var blob = new Blob(["\ufeff" + outArea.value], { type: "text/csv;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "scores_" + targetRoom + ".csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      if (st) st.textContent = "ดาวน์โหลดไฟล์ scores_" + targetRoom + ".csv เรียบร้อยแล้ว (เปิดใน Excel ภาษาไทยไม่เพี้ยน)";
      announceSR("ดาวน์โหลดไฟล์คะแนน CSV เรียบร้อยแล้ว");
    } catch (_) {
      if (st) st.textContent = "เบราว์เซอร์นี้ไม่รองรับการดาวน์โหลดไฟล์อัตโนมัติ กรุณากดปุ่ม 'คัดลอกตารางคะแนน' แทนครับ";
    }
  }

  // =========================================================================
  // 29-32. ADMIN-ONLY LIVEOPS CONSOLE (REQUIRES ADMIN KEY)
  // =========================================================================
  function adminPushPlatformMeta(overrides, successMsg) {
    if (typeof window.__isAdminUnlocked === "function" && !window.__isAdminUnlocked()) {
      announceSR("กรุณาปลดล็อกรหัส PIN ผู้ดูแลระบบก่อนใช้งานส่วนนี้ครับ");
      return;
    }
    var st = getEl("admin-liveops-status");
    var key = getAdminKey();
    if (!key) {
      if (st) st.textContent = "กรุณากรอก Server Admin Key ก่อนสั่งการเซิร์ฟเวอร์นะครับ";
      return;
    }
    fbGet("platform_meta").then(function (cur) {
      cur = cur || {};
      Object.keys(overrides).forEach(function (k) { cur[k] = overrides[k]; });
      cur.auth = key;
      cur.updatedAt = Date.now();
      return fbPut("platform_meta", cur).then(function () {
        if (st) st.textContent = successMsg;
        announceSR(successMsg);
      });
    }).catch(function (err) {
      if (st) st.textContent = "บันทึกไม่สำเร็จ (" + err.message + ") ตรวจสอบ Admin Key หรือกฎ Firebase v11";
    });
  }

  function adminLoadBugInbox() {
    if (typeof window.__isAdminUnlocked === "function" && !window.__isAdminUnlocked()) {
      announceSR("กรุณาปลดล็อกรหัส PIN ผู้ดูแลระบบก่อนดูรายงานระบบครับ");
      return;
    }
    var ul = getEl("admin-bug-inbox-list");
    if (!ul) return;
    fbGet("bug_reports").then(function (data) {
      if (!data) { ul.innerHTML = "<li>เยี่ยมมาก! ยังไม่มีรายงาน Error อัตโนมัติจากผู้เล่น</li>"; return; }
      var rows = Object.keys(data).map(function (k) { return data[k]; }).filter(Boolean);
      rows.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      ul.innerHTML = rows.slice(0, 10).map(function (r) {
        return "<li>" + escapeHtml(r.msg) + " (" + escapeHtml(r.src) + ":" + Number(r.line || 0) + ")</li>";
      }).join("");
    }).catch(function () {
      ul.innerHTML = "<li>โหลดกล่องรายงาน Error ไม่สำเร็จ</li>";
    });
  }


  // =========================================================================
  // PRIVATE & PUBLIC GROUP ROOMS (v11.4 - Stored under duels/GRP_* in Firebase)
  // =========================================================================
  var GROUP_ERA_LABELS = {
    sukhothai: "สมัยสุโขทัย (พ.ศ. 1780-1981)",
    ayutthaya: "สมัยกรุงศรีอยุธยา (พ.ศ. 1893-2310)",
    thonburi: "สมัยกรุงธนบุรี (พ.ศ. 2310-2325)",
    rattanakosin_early: "สมัยรัตนโกสินทร์ ร.1 ถึง ร.5",
    modern_2569: "สมัยไทยยุคใหม่ถึง พ.ศ. 2569"
  };
  var activeGroupRoom = null;
  var localGroupRoomsCache = {};

  function getGroupRoomKey(code) {
    return "GRP_" + String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function genGroupRoomCode() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var out = "GRP";
    for (var i = 0; i < 3; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function getPlayerAliasSafe() {
    var inp = getEl("online-player-alias");
    var v = inp && inp.value ? inp.value.trim() : "";
    return v || "นักเดินทางไทย";
  }

  function renderActiveGroupRoom() {
    var box = getEl("online-active-group-room");
    var titleEl = getEl("online-group-room-title");
    var metaEl = getEl("online-group-room-meta");
    var memUl = getEl("online-group-members");
    var chatUl = getEl("online-group-chat-list");
    var readyBtn = getEl("btn-group-toggle-ready");
    if (!box) return;
    if (!activeGroupRoom) {
      box.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    var r = activeGroupRoom;
    var eraLabel = GROUP_ERA_LABELS[r.era] || r.era;
    var privLabel = r.privacy === "public" ? "ห้องสาธารณะ" : "ห้องส่วนตัว (เข้าเฉพาะคนมีรหัส)";
    if (titleEl) titleEl.textContent = "ห้อง: " + r.name + " (รหัส " + r.code + ")";
    if (metaEl) metaEl.textContent = "ยุคสมัย: " + eraLabel + " | สถานะ: " + privLabel + " | หัวหน้าห้อง: " + r.host;

    var myName = getPlayerAliasSafe();
    var myReady = false;
    if (memUl) {
      memUl.innerHTML = "";
      var members = r.members || {};
      Object.keys(members).forEach(function (k) {
        var m = members[k];
        if (!m) return;
        if (m.name === myName) myReady = !!m.ready;
        var li = document.createElement("li");
        li.textContent = m.name + (m.isHost ? " (หัวหน้าห้อง)" : "") + " - " + (m.ready ? "พร้อมเล่นแล้ว" : "รอเพื่อน");
        memUl.appendChild(li);
      });
    }
    if (readyBtn) readyBtn.textContent = myReady ? "ยกเลิกสถานะพร้อม" : "กดพร้อมเล่น";

    if (chatUl) {
      chatUl.innerHTML = "";
      var msgs = Array.isArray(r.chat) ? r.chat : [];
      if (!msgs.length) {
        var emptyLi = document.createElement("li");
        emptyLi.textContent = "ยังไม่มีข้อความในห้องนี้ เริ่มทักทายเพื่อนได้เลยครับ";
        chatUl.appendChild(emptyLi);
      } else {
        msgs.slice(-15).forEach(function (c) {
          var li = document.createElement("li");
          li.textContent = c.sender + ": " + c.text;
          chatUl.appendChild(li);
        });
      }
    }
  }

  function saveGroupRoomRemote(room) {
    if (!room || !room.code) return Promise.resolve(false);
    localGroupRoomsCache[room.code] = room;
    var fbKey = "duels/" + getGroupRoomKey(room.code);
    return fbPut(fbKey, room).catch(function () { return false; });
  }

  function createGroupRoom() {
    var nameInp = getEl("input-group-room-name");
    var eraSel = getEl("select-group-room-era");
    var privSel = getEl("select-group-room-privacy");
    var passInp = getEl("input-group-room-pass");
    var statusEl = getEl("online-group-room-status");

    var code = genGroupRoomCode();
    var hostName = getPlayerAliasSafe();
    var roomName = (nameInp && nameInp.value.trim()) || ("ห้องของ " + hostName);
    var era = (eraSel && eraSel.value) || "ayutthaya";
    var privacy = (privSel && privSel.value) || "private";
    var pass = (passInp && passInp.value.trim()) || "";

    var room = {
      type: "group_room",
      code: code,
      name: roomName,
      era: era,
      privacy: privacy,
      pass: pass,
      host: hostName,
      createdAt: Date.now(),
      members: {},
      chat: [{ sender: "ระบบห้องกลุ่ม", text: hostName + " สร้างห้อง " + roomName + " (" + (GROUP_ERA_LABELS[era] || era) + ") เรียบร้อยแล้ว" }]
    };
    room.members[hostName] = { name: hostName, isHost: true, ready: true, joinedAt: Date.now() };
    activeGroupRoom = room;
    saveGroupRoomRemote(room);
    renderActiveGroupRoom();

    var msg = "สร้างห้อง '" + roomName + "' สำเร็จ! รหัสห้องคือ " + code + " ส่งรหัสนี้ให้เพื่อนเข้ามาร่วมยุคเดียวกันได้เลยครับ";
    if (statusEl) statusEl.textContent = msg;
    announceSR(msg);
  }

  function joinGroupRoomByCode(codeArg, passArg) {
    var codeInp = getEl("input-group-room-join-code");
    var passInp = getEl("input-group-room-join-pass");
    var statusEl = getEl("online-group-room-status");
    var rawCode = String(codeArg || (codeInp ? codeInp.value : "") || "").trim().toUpperCase();
    var typedPass = String(passArg !== undefined ? passArg : (passInp ? passInp.value : "") || "").trim();

    if (!rawCode) {
      var err = "กรุณากรอกรหัสห้องก่อนกดเข้าร่วมครับ";
      if (statusEl) statusEl.textContent = err;
      announceSR(err);
      return;
    }

    function applyJoin(room) {
      if (!room || room.type !== "group_room") {
        var nf = "ไม่พบห้องรหัส " + rawCode + " กรุณาตรวจสอบรหัสห้องกับเพื่อนอีกครั้งครับ";
        if (statusEl) statusEl.textContent = nf;
        announceSR(nf);
        return;
      }
      if (room.pass && room.pass !== typedPass) {
        var wp = "รหัสผ่านห้องไม่ถูกต้อง กรุณากรอกรหัสผ่านที่หัวหน้าห้องตั้งไว้ครับ";
        if (statusEl) statusEl.textContent = wp;
        announceSR(wp);
        return;
      }
      var myName = getPlayerAliasSafe();
      room.members = room.members || {};
      room.members[myName] = { name: myName, isHost: room.host === myName, ready: false, joinedAt: Date.now() };
      room.chat = Array.isArray(room.chat) ? room.chat : [];
      room.chat.push({ sender: "ระบบห้องกลุ่ม", text: myName + " เข้าร่วมห้องแล้ว" });
      activeGroupRoom = room;
      saveGroupRoomRemote(room);
      renderActiveGroupRoom();
      var okMsg = "เข้าร่วมห้อง '" + room.name + "' (รหัส " + room.code + ") เรียบร้อยแล้วครับ";
      if (statusEl) statusEl.textContent = okMsg;
      announceSR(okMsg);
    }

    if (localGroupRoomsCache[rawCode]) {
      applyJoin(localGroupRoomsCache[rawCode]);
      return;
    }
    fbGet("duels/" + getGroupRoomKey(rawCode)).then(function (data) {
      applyJoin(data);
    }).catch(function () {
      applyJoin(localGroupRoomsCache[rawCode] || null);
    });
  }

  function refreshPublicGroupLobby() {
    var ul = getEl("online-public-rooms-list");
    if (!ul) return;
    ul.innerHTML = "<li>กำลังโหลดรายชื่อห้องสาธารณะ...</li>";
    function renderLobby(rooms) {
      ul.innerHTML = "";
      var pub = rooms.filter(function (r) { return r && r.type === "group_room" && r.privacy === "public"; });
      if (!pub.length) {
        ul.innerHTML = "<li>ยังไม่มีห้องสาธารณะเปิดอยู่ คุณสามารถสร้างห้องใหม่แล้วชวนเพื่อนได้เลยครับ</li>";
        return;
      }
      pub.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      pub.slice(0, 10).forEach(function (r) {
        var li = document.createElement("li");
        var eraLabel = GROUP_ERA_LABELS[r.era] || r.era;
        var count = r.members ? Object.keys(r.members).length : 1;
        var span = document.createElement("span");
        span.textContent = r.name + " | รหัส: " + r.code + " | " + eraLabel + " | สมาชิก " + count + " คน ";
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn";
        btn.textContent = "เข้าร่วมห้องนี้";
        btn.addEventListener("click", function () { joinGroupRoomByCode(r.code, ""); });
        li.appendChild(span);
        li.appendChild(btn);
        ul.appendChild(li);
      });
    }
    fbGet("duels").then(function (data) {
      var list = [];
      if (data && typeof data === "object") {
        Object.keys(data).forEach(function (k) {
          if (k.indexOf("GRP_") === 0 && data[k]) list.push(data[k]);
        });
      }
      Object.keys(localGroupRoomsCache).forEach(function (c) {
        if (!list.some(function (x) { return x.code === c; })) list.push(localGroupRoomsCache[c]);
      });
      renderLobby(list);
    }).catch(function () {
      renderLobby(Object.keys(localGroupRoomsCache).map(function (c) { return localGroupRoomsCache[c]; }));
    });
  }

  function toggleGroupReady() {
    if (!activeGroupRoom) return;
    var myName = getPlayerAliasSafe();
    activeGroupRoom.members = activeGroupRoom.members || {};
    var cur = activeGroupRoom.members[myName] || { name: myName, isHost: false, ready: false };
    cur.ready = !cur.ready;
    activeGroupRoom.members[myName] = cur;
    saveGroupRoomRemote(activeGroupRoom);
    renderActiveGroupRoom();
    announceSR(cur.ready ? "เปลี่ยนสถานะเป็นพร้อมเล่นแล้วครับ" : "ยกเลิกสถานะพร้อมเล่นแล้วครับ");
  }

  function sendGroupChat(customText) {
    if (!activeGroupRoom) return;
    var inp = getEl("input-group-chat-msg");
    var txt = customText !== undefined ? customText : (inp ? inp.value.trim() : "");
    if (!txt) return;
    if (inp && customText === undefined) inp.value = "";
    activeGroupRoom.chat = Array.isArray(activeGroupRoom.chat) ? activeGroupRoom.chat : [];
    activeGroupRoom.chat.push({ sender: getPlayerAliasSafe(), text: txt, ts: Date.now() });
    saveGroupRoomRemote(activeGroupRoom);
    renderActiveGroupRoom();
    announceSR("ส่งข้อความในห้องเรียบร้อยแล้ว");
  }

  function rollGroupDice() {
    if (!activeGroupRoom) return;
    var roll = Math.floor(Math.random() * 6) + 1;
    sendGroupChat("ทอยลูกเต๋ากลุ่ม (1d6) ได้แต้ม " + roll + " ครับ!");
  }

  function copyGroupInvite() {
    if (!activeGroupRoom) return;
    var eraLabel = GROUP_ERA_LABELS[activeGroupRoom.era] || activeGroupRoom.era;
    var txt = "ชวนมาเล่นเกมประวัติศาสตร์ไทยด้วยกัน! ห้อง: " + activeGroupRoom.name + " | รหัสห้อง: " + activeGroupRoom.code + " | ยุค: " + eraLabel + " | เข้าที่ศูนย์กลางออนไลน์ -> ห้องเล่นกลุ่มส่วนตัว";
    var statusEl = getEl("online-group-room-status");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(function () {});
    }
    if (statusEl) statusEl.textContent = "คัดลอกคำเชิญแล้ว: " + txt;
    announceSR("คัดลอกรหัสห้อง " + activeGroupRoom.code + " และคำเชิญเรียบร้อยแล้วครับ");
  }

  function startGroupEraPlay() {
    if (!activeGroupRoom) return;
    var rc = getEl("input-room-code");
    if (rc) rc.value = activeGroupRoom.code;
    var quickBtn = getEl("btn-quick-play");
    if (quickBtn) quickBtn.click();
    announceSR("เริ่มเข้าสู่เนื้อเรื่องยุคของห้อง " + activeGroupRoom.name + " รหัส " + activeGroupRoom.code + " แล้วครับ");
  }

  function leaveGroupRoom() {
    if (!activeGroupRoom) return;
    var oldName = activeGroupRoom.name;
    activeGroupRoom = null;
    renderActiveGroupRoom();
    var statusEl = getEl("online-group-room-status");
    if (statusEl) statusEl.textContent = "ออกจากห้อง '" + oldName + "' เรียบร้อยแล้วครับ";
    announceSR("ออกจากห้องกลุ่มเรียบร้อยแล้ว");
  }

  // =========================================================================
  // INITIALIZATION & TAB ROUTING
  // =========================================================================
  function switchOnlineTab(tabId) {
    var tabMap = {
      "online-panel-rooms": "btn-online-tab-rooms",
      "online-panel-arena": "btn-online-tab-arena",
      "online-panel-social": "btn-online-tab-social",
      "online-panel-cloud": "btn-online-tab-cloud"
    };
    Object.keys(tabMap).forEach(function (pid) {
      var active = pid === tabId;
      var el = getEl(pid);
      if (el) el.classList.toggle("hidden", !active);
      var tb = getEl(tabMap[pid]);
      if (tb) {
        tb.setAttribute("aria-selected", active ? "true" : "false");
        tb.classList.toggle("btn-primary", active);
      }
    });
    if (tabId === "online-panel-rooms") { renderActiveGroupRoom(); refreshPublicGroupLobby(); }
    if (tabId === "online-panel-arena") { loadLiveQuizBattle(); loadGuildWar(); loadทำเนียบความเร็วBoard(); }
    if (tabId === "online-panel-social") { loadFreeTableMessages(); loadLivePoll(); }
  }

  function initOnlinePlatform() {
    // Open Online Hub
    bindClick("btn-open-online-hub", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var hub = getEl("screen-online-hub");
      if (hub) hub.classList.remove("hidden");
      var h = getEl("online-hub-heading");
      if (h) h.focus();
      updateServerStatusAndPresence();
      switchOnlineTab("online-panel-rooms");
      announceSR("เข้าสู่ศูนย์กลางออนไลน์ 30 ระบบแล้วครับ");
    });

    bindClick("btn-close-online-hub", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var st = getEl("screen-start");
      if (st) st.classList.remove("hidden");
      var h = getEl("start-heading");
      if (h) h.focus();
      announceSR("กลับสู่หน้าแรกแล้วครับ");
    });

    bindClick("btn-online-tab-rooms", function () { switchOnlineTab("online-panel-rooms"); announceSR("แท็บห้องเล่นกลุ่มส่วนตัว"); });
    bindClick("btn-online-tab-arena", function () { switchOnlineTab("online-panel-arena"); announceSR("แท็บแข่งขันสดและสำนัก"); });
    bindClick("btn-group-room-create", createGroupRoom);
    bindClick("btn-group-room-join", function () { joinGroupRoomByCode(); });
    bindClick("btn-group-room-refresh-lobby", refreshPublicGroupLobby);
    bindClick("btn-group-copy-invite", copyGroupInvite);
    bindClick("btn-group-toggle-ready", toggleGroupReady);
    bindClick("btn-group-start-era", startGroupEraPlay);
    bindClick("btn-group-send-chat", function () { sendGroupChat(); });
    bindClick("btn-group-roll-dice", rollGroupDice);
    bindClick("btn-group-leave", leaveGroupRoom);
    bindClick("btn-online-tab-social", function () { switchOnlineTab("online-panel-social"); });
    bindClick("btn-online-tab-cloud", function () { switchOnlineTab("online-panel-cloud"); });

    bindClick("btn-refresh-live-quiz", loadLiveQuizBattle);
    bindClick("btn-duel-create", function () { createOrJoinDuel(true); });
    bindClick("btn-duel-join", function () { createOrJoinDuel(false); });
    bindClick("btn-guild-join", joinGuildAndContribute);
    bindClick("btn-table-send", function () { sendFreeTableMessage(); });
    bindClick("btn-table-dice", function () {
      var roll = Math.floor(Math.random() * 6) + 1;
      sendFreeTableMessage("[ทอยลูกเต๋าประวัติศาสตร์ 1d6] ได้แต้ม " + roll + "!");
    });
    bindClick("btn-wall-send", function () { submitWallOrGlossary("historical_wall", "input-wall-msg", "online-wall-status", "ข้อความบอร์ดความรู้"); });
    bindClick("btn-glossary-send", function () { submitWallOrGlossary("glossary_submissions", "input-glossary-msg", "online-glossary-status", "เกร็ดประวัติศาสตร์ท้องถิ่น"); });
    bindClick("btn-cloud-upload", cloudSaveUpload);
    bindClick("btn-cloud-download", cloudSaveDownload);
    bindClick("btn-trade-create", function () { createOrClaimRelicTrade(true); });
    bindClick("btn-trade-claim", function () { createOrClaimRelicTrade(false); });
    bindClick("btn-daily-streak", claimDailyStreak);

    // Teacher Live Controls (v11.4 Multi-School + Thai & Social)
    bindClick("btn-teacher-gen-room", teacherGenerateRoomCode);
    bindClick("btn-teacher-copy-student-guide", teacherCopyStudentGuide);
    bindClick("btn-teacher-load-preset", teacherLoadPresetQuiz);
    bindClick("btn-teacher-publish-quiz", teacherPublishQuiz);
    bindClick("btn-teacher-close-quiz", teacherCloseQuiz);
    bindClick("btn-teacher-export-csv", teacherExportCsv);
    bindClick("btn-teacher-copy-csv", teacherCopyCsv);
    bindClick("btn-teacher-download-csv", teacherDownloadCsv);
    var thaiTopicSel = getEl("select-teacher-thai-topic");
    if (thaiTopicSel && !thaiTopicSel.dataset.bound) {
      thaiTopicSel.dataset.bound = "1";
      thaiTopicSel.addEventListener("change", renderTeacherThaiGuide);
      renderTeacherThaiGuide();
    }
    bindClick("btn-copy-teacher-thai-guide", function () {
      var box = getEl("teacher-thai-guide-content");
      var st = getEl("teacher-live-status");
      if (box && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(box.textContent || "").catch(function () {});
      }
      if (st) st.textContent = "คัดลอกแผนสอน 50 นาทีวิชาภาษาไทยเรียบร้อยแล้วครับ";
      announceSR("คัดลอกแผนสอนภาษาไทยเรียบร้อยแล้ว");
    });

    // Admin LiveOps Controls
    bindClick("btn-admin-push-breaking", function () {
      var inp = getEl("input-admin-breaking-event");
      adminPushPlatformMeta({ breakingEvent: inp ? inp.value.trim() : "", latestVersion: CURRENT_APP_VERSION }, "ส่งข่าวด่วนประวัติศาสตร์ขึ้นหน้าแรกทุกเครื่องเรียบร้อยแล้ว");
    });
    bindClick("btn-admin-toggle-maint", function () {
      var chk = getEl("chk-admin-maintenance");
      var on = chk ? chk.checked : false;
      adminPushPlatformMeta({ maintenanceMode: on, maintenanceMsg: "กำลังปรับปรุงระบบชั่วคราว" }, on ? "เปิดโหมดปิดปรับปรุงชั่วคราวแล้ว" : "ปิดโหมดปรับปรุง เปิดให้ผู้เล่นเข้าใช้งานปกติแล้ว");
    });
    bindClick("btn-admin-load-bugs", adminLoadBugInbox);

    initInGameOnlineHooks();
    updateServerStatusAndPresence();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOnlinePlatform);
  } else {
    initOnlinePlatform();
  }

  window.ThaiHistoryOnline = {
    version: CURRENT_APP_VERSION,
    refreshStatus: updateServerStatusAndPresence,
    incrementStat: incrementCommunityStat
  };
})();