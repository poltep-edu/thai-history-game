/* THAI HISTORY – LIFE THROUGH TIME (v11.0 Modular Online Platform Engine)
 * On-Demand Firebase Realtime Database Engine (32 Online Systems)
 * Roles: Player Hub | Teacher Classroom Suite | Admin LiveOps
 * Accessibility First: VoiceOver / TalkBack / NVDA Linear Output
 */
(function () {
  "use strict";

  var FB_BASE = "https://thai-history-game-b7bda-default-rtdb.asia-southeast1.firebasedatabase.app";
  var CURRENT_APP_VERSION = "11.0";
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
        statusEl.textContent = "สถานะเซิร์ฟเวอร์สิงคโปร์: ออนไลน์ปกติ (" + ping + " ms)";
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
      if (statusEl) statusEl.textContent = "สถานะเซิร์ฟเวอร์: โหมดออฟไลน์ (เล่นคนเดียวได้ปกติ)";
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
  function loadLiveQuizBattle() {
    var box = getEl("online-live-quiz-box");
    if (!box) return;
    box.innerHTML = "<p>กำลังตรวจสอบห้องแข่งตอบคำถามสด...</p>";
    fbGet("live_quiz").then(function (q) {
      if (!q || !q.active || !q.question) {
        box.innerHTML = "<p>ยังไม่มีห้องแข่ง Live Quiz เปิดอยู่ในขณะนี้ (ครูหรือผู้ดูแลระบบสามารถเปิดห้องได้ในโหมดครู)</p>";
        return;
      }
      var html = "<p><strong>ห้องแข่งสด (" + escapeHtml(q.roomCode || "GLOBAL") + "):</strong> " + escapeHtml(q.question) + "</p>";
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
          fbPut("live_quiz_scores/" + getClientId(), {
            alias: alias,
            roomCode: q.roomCode || "GLOBAL",
            score: score,
            correct: isRight,
            ts: Date.now()
          }).catch(function () {});
          incrementCommunityStat(score);
          if (fb) fb.textContent = isRight ? "ตอบถูกต้อง! ส่งคะแนน +100 ขึ้นกระดานสดแล้ว" : "ยังไม่ตรงเฉลย แต่ได้รับ +20 คะแนนความพยายามและส่งขึ้นกระดานแล้ว";
          announceSR(fb ? fb.textContent : "ส่งคำตอบแล้ว");
        });
        optsDiv.appendChild(b);
      });
    }).catch(function () {
      box.innerHTML = "<p>ไม่สามารถเชื่อมต่อห้อง Live Quiz ได้ (ตรวจสอบอินเทอร์เน็ตหรือกฎ Firebase)</p>";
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
        if (st) st.textContent = "สร้างห้องดวลไม่สำเร็จ ตรวจสอบการเชื่อมต่อและกฎ Firebase";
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

  function loadSpeedrunBoard() {
    var ul = getEl("online-speedrun-list");
    if (!ul) return;
    fbGet("speedruns").then(function (data) {
      if (!data) { ul.innerHTML = "<li>ยังไม่มีสถิติ Speedrun ลองส่งสถิติแรกของคุณเลย!</li>"; return; }
      var rows = Object.keys(data).map(function (k) { return data[k]; }).filter(Boolean);
      rows.sort(function (a, b) { return (a.seconds || 9999) - (b.seconds || 9999); });
      ul.innerHTML = rows.slice(0, 10).map(function (r, i) {
        return "<li>อันดับ " + (i + 1) + ": " + escapeHtml(r.alias) + " — " + Number(r.seconds || 0) + " วินาที (" + escapeHtml(r.mode || "โหมดหลัก") + ")</li>";
      }).join("");
    }).catch(function () {
      ul.innerHTML = "<li>โหลดกระดาน Speedrun ไม่สำเร็จ</li>";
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
      if (st) st.textContent = "บันทึกคลาวด์ไม่สำเร็จ ตรวจสอบการเชื่อมต่อและกฎ Firebase";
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
  // 24-28. TEACHER CLASSROOM LIVE SUITE
  // =========================================================================
  function teacherPublishQuiz() {
    var roomInp = getEl("teacher-live-room-code");
    var qInp = getEl("teacher-live-question");
    var o1 = getEl("teacher-live-opt1");
    var o2 = getEl("teacher-live-opt2");
    var o3 = getEl("teacher-live-opt3");
    var ansSel = getEl("teacher-live-correct");
    var st = getEl("teacher-live-status");
    var room = (roomInp && roomInp.value.trim()) || "CLASS-01";
    var q = qInp ? cleanText(qInp.value, 240) : "";
    if (!q) {
      if (st) st.textContent = "กรุณาพิมพ์คำถามก่อนปล่อยโจทย์ลงห้องเรียนนะครับ";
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
    fbPut("live_quiz", payload).then(function () {
      if (st) st.textContent = "ปล่อยโจทย์สดลงห้อง " + room + " สำเร็จแล้ว! นักเรียนกดเข้าแท็บแข่งตอบคำถามสดได้เลย";
      announceSR("ปล่อยโจทย์สดลงห้องเรียนเรียบร้อยแล้ว");
    }).catch(function () {
      if (st) st.textContent = "ปล่อยโจทย์ไม่สำเร็จ (ตรวจสอบกฎ Firebase v11)";
    });
  }

  function teacherExportCsv() {
    var st = getEl("teacher-live-status");
    fbGet("live_quiz_scores").then(function (data) {
      if (!data) {
        if (st) st.textContent = "ยังไม่มีคะแนนนักเรียนส่งเข้ามา";
        return;
      }
      var lines = ["ชื่อนักเรียน,ห้องเรียน,คะแนน,ตอบถูก"];
      Object.keys(data).forEach(function (k) {
        var r = data[k];
        if (!r) return;
        lines.push('"' + String(r.alias || "").replace(/"/g, '""') + '","' + String(r.roomCode || "") + '",' + Number(r.score || 0) + ',' + (r.correct ? "ถูก" : "ผิด"));
      });
      var csvText = lines.join("\n");
      var outArea = getEl("teacher-csv-output");
      if (outArea) {
        outArea.classList.remove("hidden");
        outArea.value = csvText;
      }
      if (st) st.textContent = "สร้างรายงานคะแนน CSV สำเร็จ (" + (lines.length - 1) + " รายการ) คัดลอกไปวางใน Excel ได้ทันที";
      announceSR("สร้างรายงานคะแนนนักเรียนเรียบร้อยแล้ว");
    }).catch(function () {
      if (st) st.textContent = "ดึงคะแนนนักเรียนไม่สำเร็จ";
    });
  }

  // =========================================================================
  // 29-32. ADMIN-ONLY LIVEOPS CONSOLE (REQUIRES ADMIN KEY)
  // =========================================================================
  function adminPushPlatformMeta(overrides, successMsg) {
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
  // INITIALIZATION & TAB ROUTING
  // =========================================================================
  function switchOnlineTab(tabId) {
    ["online-panel-arena", "online-panel-social", "online-panel-cloud"].forEach(function (pid) {
      var el = getEl(pid);
      if (el) el.classList.toggle("hidden", pid !== tabId);
    });
    if (tabId === "online-panel-arena") { loadLiveQuizBattle(); loadGuildWar(); loadSpeedrunBoard(); }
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
      switchOnlineTab("online-panel-arena");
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

    bindClick("btn-online-tab-arena", function () { switchOnlineTab("online-panel-arena"); });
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

    // Teacher Live Controls
    bindClick("btn-teacher-publish-quiz", teacherPublishQuiz);
    bindClick("btn-teacher-export-csv", teacherExportCsv);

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