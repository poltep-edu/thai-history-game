/* ภารกิจทีมสืบคดีประวัติศาสตร์: 3 บทบาท ถือหลักฐานคนละชิ้น (ลบบันทึกเก่าเกิน 7 วันอัตโนมัติ) */
(function () {
  "use strict";
  var MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 วัน
  var CASES = [
    { clues: ["ก่อนหน้านั้น การค้าต่างประเทศถูกควบคุมโดยพระคลังสินค้าของหลวง", "ข้อตกลงกำหนดภาษีสินค้าขาเข้าไว้ร้อยละ 3", "คนในบังคับของต่างชาติคู่สัญญาได้สิทธิขึ้นศาลกงสุลของตน"],
      answer: "สนธิสัญญาเบาว์ริง พ.ศ. 2398", others: ["การเลิกทาสในรัชกาลที่ 5", "การเปลี่ยนแปลงการปกครอง พ.ศ. 2475"],
      think: "สยามได้อะไรและเสียอะไรจากข้อตกลงนี้" },
    { clues: ["กฎหมาย พ.ศ. 2417 ให้ลูกทาสที่เกิดตั้งแต่ พ.ศ. 2411 มีค่าตัวลดลง และเป็นไทเมื่ออายุ 21 ปี", "พ.ศ. 2448 มีกฎหมายห้ามการซื้อขายคนลงเป็นทาส", "รัฐเลือกเปลี่ยนแปลงทีละขั้น เพื่อให้ทั้งนายเงินและทาสปรับตัว"],
      answer: "การเลิกทาสในรัชกาลที่ 5", others: ["สนธิสัญญาเบาว์ริง พ.ศ. 2398", "การปฏิรูปการปกครองแบบมณฑลเทศาภิบาล"],
      think: "การเปลี่ยนแบบค่อยเป็นค่อยไปมีข้อดีข้อเสียอย่างไร" },
    { clues: ["เจ้าฟ้ามงกุฎทรงพบโบราณวัตถุชิ้นนี้ที่เมืองเก่าเมื่อ พ.ศ. 2376", "ข้อความเล่าว่าเจ้าเมืองไม่เก็บภาษีผ่านด่านจากผู้ค้าขาย", "ข้อความเล่าว่าราษฎรที่เดือดร้อนสั่นกระดิ่งที่ประตูเพื่อร้องทุกข์ได้"],
      answer: "ศิลาจารึกสุโขทัยหลักที่ 1", others: ["กฎหมายตราสามดวง", "พระราชพงศาวดารกรุงศรีอยุธยา"],
      think: "นักประวัติศาสตร์ยังถกเถียงเรื่องอายุของหลักฐานชิ้นนี้ เราควรตรวจสอบหลักฐานอย่างไร" }
  ];
  function init() {
    if (document.getElementById("detective-card")) return;
    var host = document.getElementById("th-minigames-hub");
    if (!host) return;
    var box = document.createElement("details");
    box.id = "detective-card";
    box.className = "card";
    var postHub = document.getElementById("post-login-hub");
    if (postHub && (postHub.hidden || postHub.classList.contains("hidden"))) {
      box.classList.add("hidden");
      box.setAttribute("hidden", "");
      box.setAttribute("aria-hidden", "true");
    }
    box.innerHTML = '<summary style="cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center;">ภารกิจทีมสืบคดีประวัติศาสตร์</summary><p>เล่น 3 คน ใช้รหัสห้องเดียวกัน แต่เลือกบทบาทต่างกัน เล่าหลักฐานของตนให้ทีมฟังแล้วช่วยกันสรุป (บันทึกที่เก่าเกิน 7 วันจะถูกลบอัตโนมัติ)</p><label>รหัสห้อง 6 ตัว <input id="dt-code" maxlength="6" autocomplete="off" autocapitalize="characters"></label> <button type="button" class="btn" id="dt-new" aria-label="สร้างรหัสห้องสืบคดี 6 ตัวใหม่" style="min-height:44px;">สร้างรหัสใหม่</button> <button type="button" class="btn" id="dt-share" aria-label="คัดลอกหรือแชร์รหัสห้องสืบคดีเพื่อชวนเพื่อน" style="min-height:44px;">ชวนเพื่อน</button> <button type="button" class="btn" id="dt-close" aria-label="ปิดภารกิจทีมสืบคดีและคืนโฟกัสกลับไปยังหัวข้อ" style="min-height:44px;">ปิดภารกิจ</button><p><label>บทบาท <select id="dt-role"><option value="0">นักจดหมายเหตุ</option><option value="1">นักสำรวจ</option><option value="2">นักวิเคราะห์</option></select></label> <button type="button" class="btn" id="dt-open" aria-label="เปิดดูหลักฐานประจำบทบาทในห้องสืบคดีนี้" style="min-height:44px;">เปิดหลักฐาน</button></p><p id="dt-clue" tabindex="-1"></p><div id="dt-game" hidden><label>บันทึกถึงทีม <input id="dt-note" maxlength="200"></label> <button type="button" class="btn" id="dt-send" aria-label="ส่งบันทึกเบาะแสถึงเพื่อนร่วมทีมสืบคดี" style="min-height:44px;">ส่งบันทึก</button> <button type="button" class="btn" id="dt-load" aria-label="โหลดและอ่านบันทึกจากเพื่อนร่วมทีมสืบคดี" style="min-height:44px;">อ่านบันทึกทีม</button> <button type="button" class="btn" id="dt-del" aria-label="ลบบันทึกเบาะแสของคุณออกจากห้องสืบคดีนี้" style="min-height:44px;">ลบบันทึกของฉัน</button><ul id="dt-list" aria-label="รายการบันทึกจากทีมสืบคดี"></ul><p id="dt-q">ทีมสรุปว่าหลักฐานชี้ไปที่เรื่องใด</p><div id="dt-ans" role="group" aria-labelledby="dt-q"></div></div><p id="dt-status"></p>';
    host.appendChild(box);
    var summaryEl = box.querySelector("summary");
    var lastTriggerEl = null;
    var $ = function (id) { return box.querySelector("#dt-" + id); };
    var room = "", role = 0;
    function closeAndRestoreFocus() {
      box.open = false;
      var target = (lastTriggerEl && document.contains(lastTriggerEl)) ? lastTriggerEl : summaryEl;
      lastTriggerEl = null;
      if (target && typeof target.focus === "function") {
        try { target.focus({ preventScroll: true }); } catch (_) { try { target.focus(); } catch (__) {} }
      }
    }
    if ($("close")) $("close").onclick = closeAndRestoreFocus;
    box.addEventListener("keydown", function (ev) {
      if (ev && ev.key === "Escape" && box.open) {
        ev.preventDefault();
        closeAndRestoreFocus();
      }
    });
    function say(t) { $("status").textContent = t; if (t && typeof window.announce === "function") window.announce(t, "polite"); }
    function code() {
      var c = $("code").value.trim().toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(c)) { say("กรุณาใส่รหัสห้อง เป็นอักษรอังกฤษหรือตัวเลข 6 ตัว"); return ""; }
      return c;
    }
    function online(fn) {
      var core = window.ThaiHistoryOnline;
      if (!core) { say("ระบบออนไลน์ยังไม่พร้อม"); return; }
      core.ensureAnonAuth().then(function (s) {
        if (!s || !s.localId) throw new Error("auth");
        return fn(core, s.localId, s.idToken);
      }).catch(function () { say("เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง"); });
    }
    function reset() { $("game").hidden = true; $("clue").textContent = ""; $("list").textContent = ""; say(""); }
    $("code").oninput = reset;
    $("role").onchange = reset;
    $("new").onclick = function () {
      var abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", c = "";
      for (var i = 0; i < 6; i++) c += abc[Math.floor(Math.random() * abc.length)];
      reset(); $("code").value = c; say("รหัสห้องคือ " + c.split("").join(" "));
    };
    $("share").onclick = function () {
      var c = code();
      if (!c) return;
      var text = "มาร่วมทีมสืบคดีประวัติศาสตร์ รหัสห้อง " + c + " " + location.href.split("#")[0];
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { say("คัดลอกคำชวนแล้ว"); }, function () { say(text); });
      else say(text);
    };
    $("open").onclick = function () {
      var c = code();
      if (!c) return;
      reset(); room = c; role = Number($("role").value);
      var n = 0;
      for (var i = 0; i < c.length; i++) n += c.charCodeAt(i);
      var item = CASES[n % CASES.length];
      $("clue").textContent = "หลักฐานของคุณ: " + item.clues[role];
      var opts = [item.answer].concat(item.others).sort(function () { return Math.random() - 0.5; });
      $("ans").textContent = "";
      opts.forEach(function (o) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "btn"; b.style.minHeight = "44px"; b.style.margin = "4px"; b.textContent = o;
        b.setAttribute("aria-label", "ตอบสรุปคดีว่า " + o);
        b.onclick = function () {
          say(o === item.answer ? "ไขคดีสำเร็จ คำตอบคือ " + o + " คำถามชวนคิด: " + item.think : "ยังไม่ใช่ ลองถามหลักฐานจากเพื่อนร่วมทีมอีกครั้ง");
        };
        $("ans").appendChild(b);
      });
      $("game").hidden = false; $("clue").focus();
    };
    $("send").onclick = function () {
      var note = $("note").value.trim();
      if (!note) { say("กรุณาพิมพ์หรือพูดข้อความก่อนส่ง"); return; }
      online(function (core, uid, tok) {
        return core.fbPut("detective_rooms/" + room + "/" + uid, { role: role, note: note, ts: Date.now() }, tok).then(function () { say("ส่งบันทึกแล้ว"); });
      });
    };
    $("del").onclick = function () {
      if (!room) { say("กรุณาเปิดหลักฐานของห้องก่อนลบบันทึกครับ"); return; }
      online(function (core, uid, tok) {
        return core.fbPut("detective_rooms/" + room + "/" + uid, null, tok).then(function () {
          $("note").value = "";
          say("ลบบันทึกของคุณเรียบร้อยแล้ว กดอ่านบันทึกทีมเพื่ออัปเดตรายการ");
        });
      });
    };
    $("load").onclick = function () {
      if (!room) { say("กรุณาเปิดหลักฐานของห้องก่อนอ่านบันทึกทีมครับ"); return; }
      say("กำลังโหลดและตรวจสอบบันทึกเก่า...");
      online(function (core, uid, tok) {
        return core.fbGet("detective_rooms/" + room, tok).then(function (all) {
          var names = ["นักจดหมายเหตุ", "นักสำรวจ", "นักวิเคราะห์"];
          var now = Date.now();
          var items = [];
          var deleteTasks = [];
          var expiredCount = 0;
          Object.keys(all || {}).forEach(function (k) {
            var m = all[k];
            var ts = (m && typeof m.ts === "number") ? m.ts : Number(m && m.ts);
            var isExpired = !m || !isFinite(ts) || ts <= 0 || (now - ts) > MAX_AGE_MS;
            if (isExpired) {
              expiredCount++;
              deleteTasks.push(
                core.fbPut("detective_rooms/" + room + "/" + encodeURIComponent(k), null, tok).catch(function () { return false; })
              );
              return;
            }
            if (typeof m.note === "string") items.push(m);
          });
          items.sort(function (a, b) { return Number(b.ts) - Number(a.ts); });
          $("list").textContent = "";
          items.forEach(function (m) {
            var li = document.createElement("li");
            li.textContent = (names[m.role] || "สมาชิกทีม") + ": " + m.note;
            $("list").appendChild(li);
          });
          var cleanupNote = expiredCount > 0 ? " (ลบบันทึกเก่าเกิน 7 วันอัตโนมัติ " + expiredCount + " รายการ)" : "";
          say("มีบันทึกจากทีม " + items.length + " ข้อความ" + cleanupNote);
          if (deleteTasks.length) {
            return Promise.all(deleteTasks);
          }
        });
      });
    };
    function openWithCode(roomCode, autoOpenClue) {
      try { lastTriggerEl = document.activeElement || null; } catch (_) { lastTriggerEl = null; }
      var clean = String(roomCode || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      if (clean.length !== 6) {
        var abc2 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        clean = "";
        for (var j = 0; j < 6; j++) clean += abc2[Math.floor(Math.random() * abc2.length)];
      }
      var drawer = document.getElementById("th-extras-drawer");
      if (drawer && typeof drawer.open === "boolean") drawer.open = true;
      box.open = true;
      reset();
      $("code").value = clean;
      if (autoOpenClue !== false) {
        $("open").click();
      } else {
        say("เปิดห้องสืบคดีร่วมกับปาร์ตี้ รหัสห้องคือ " + clean.split("").join(" "));
        try { $("code").focus(); } catch (_) {}
      }
      try { box.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) {}
      return { ok: true, code: clean };
    }
    window.ThaiHistoryDetective = {
      openWithCode: openWithCode,
      getCurrentCode: function () { return room || String(($("code") && $("code").value) || "").trim().toUpperCase(); },
      generateCode: function () {
        var abc3 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", out = "";
        for (var k = 0; k < 6; k++) out += abc3[Math.floor(Math.random() * abc3.length)];
        return out;
      }
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

