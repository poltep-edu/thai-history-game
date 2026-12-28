/* ข้อความเสียงกลุ่ม: ผู้เล่นละ 1 ข้อความล่าสุด ยาวไม่เกิน 15 วินาที */
(function () {
  "use strict";
  var LIMIT = 200000;
  function init() {
    var box = document.createElement("details");
    box.className = "card";
    box.innerHTML = '<summary>ข้อความเสียงกลุ่ม</summary><p>ผู้เล่นออนไลน์ทุกคนฟังได้ อย่าบอกข้อมูลส่วนตัว</p><button type="button" class="btn" id="vc-rec">เริ่มอัดเสียง</button> <button type="button" class="btn" id="vc-send" disabled>ส่ง</button> <button type="button" class="btn" id="vc-cancel" disabled>ยกเลิก</button> <button type="button" class="btn" id="vc-load">โหลดข้อความ</button> <button type="button" class="btn" id="vc-del">ลบข้อความของฉัน</button><p id="vc-status" role="status"></p><ul id="vc-list"></ul>';
    (document.querySelector("main") || document.body).appendChild(box);
    var $ = function (id) { return box.querySelector("#vc-" + id); };
    var rec = null, clip = "", timer = null, cancelled = false;
    function say(t) { $("status").textContent = t; }
    function ready() { $("send").disabled = !clip; $("cancel").disabled = !clip && !rec; }
    function online(fn) {
      var core = window.ThaiHistoryOnline;
      if (!core) { say("ระบบออนไลน์ยังไม่พร้อม"); return; }
      core.ensureAnonAuth().then(function (s) {
        if (!s || !s.localId) throw new Error("auth");
        return fn(core, s.localId, s.idToken);
      }).catch(function () { say("ทำรายการไม่สำเร็จ ตรวจอินเทอร์เน็ตหรือสิทธิ์ใช้งาน"); });
    }
    function stop() { clearTimeout(timer); if (rec && rec.state !== "inactive") rec.stop(); }
    $("rec").onclick = function () {
      if (rec) { stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) { say("อุปกรณ์นี้อัดเสียงไม่ได้"); return; }
      $("rec").disabled = true;
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var opt = { audioBitsPerSecond: 32000 }, parts = [];
        if (MediaRecorder.isTypeSupported("audio/mp4")) opt.mimeType = "audio/mp4";
        rec = new MediaRecorder(stream, opt);
        cancelled = false; clip = "";
        rec.ondataavailable = function (e) { parts.push(e.data); };
        rec.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); });
          var type = rec.mimeType; rec = null; $("rec").textContent = "เริ่มอัดเสียง";
          if (cancelled) { say("ยกเลิกแล้ว"); ready(); return; }
          var fr = new FileReader();
          fr.onload = function () {
            if (fr.result.length > LIMIT) say("ไฟล์เสียงใหญ่เกินไป ลองพูดให้สั้นลง");
            else { clip = fr.result; say("อัดเสร็จแล้ว กดส่งหรือยกเลิก"); }
            ready();
          };
          fr.readAsDataURL(new Blob(parts, { type: type }));
        };
        rec.start();
        $("rec").disabled = false; $("rec").textContent = "หยุดอัดเสียง"; ready();
        timer = setTimeout(stop, 15000);
      }).catch(function () { $("rec").disabled = false; say("ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน"); });
    };
    $("cancel").onclick = function () {
      if (rec) { cancelled = true; stop(); } else { clip = ""; say("ยกเลิกแล้ว"); ready(); }
    };
    $("send").onclick = function () {
      var audio = clip;
      if (!audio) return;
      $("send").disabled = true;
      online(function (core, uid, tok) {
        var name = "";
        try { name = localStorage.getItem("th_online_alias_v1") || ""; } catch (_) {}
        return core.fbPut("voice_messages/" + uid, { name: (name || "ผู้เล่น").slice(0, 40), audio: audio, ts: Date.now() }, tok).then(function () {
          clip = ""; ready(); say("ส่งแล้ว");
        });
      });
      setTimeout(ready, 3000);
    };
    $("load").onclick = function () {
      say("กำลังโหลด");
      online(function (core, uid, tok) {
        return core.fbGet("voice_messages", tok).then(function (all) {
          var items = Object.keys(all || {}).map(function (k) { return all[k]; })
            .filter(function (m) { return m && /^data:audio\//.test(m.audio); })
            .sort(function (a, b) { return b.ts - a.ts; }).slice(0, 10);
          $("list").textContent = "";
          items.forEach(function (m) {
            var li = document.createElement("li"), p = document.createElement("p"), au = document.createElement("audio");
            p.textContent = m.name + " เวลา " + new Date(m.ts).toLocaleString("th-TH");
            au.controls = true; au.src = m.audio; au.setAttribute("aria-label", "ข้อความเสียงจาก " + m.name);
            li.appendChild(p); li.appendChild(au); $("list").appendChild(li);
          });
          say(items.length ? "มี " + items.length + " ข้อความ" : "ยังไม่มีข้อความ");
        });
      });
    };
    $("del").onclick = function () {
      online(function (core, uid, tok) {
        return core.fbPut("voice_messages/" + uid, null, tok).then(function () { say("ลบแล้ว กดโหลดข้อความเพื่อดูรายการใหม่"); });
      });
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
