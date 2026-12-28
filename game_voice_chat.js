/* ข้อความเสียงกลุ่ม: ผู้เล่นละ 1 ข้อความล่าสุด ยาวไม่เกิน 15 วินาที (ลบอัตโนมัติฝั่งไคลเอนต์เมื่อเก่าเกิน 24 ชั่วโมง) */
(function () {
  "use strict";
  var LIMIT = 195000;
  var MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 ชั่วโมง
  function init() {
    var box = document.createElement("details");
    box.className = "card";
    box.innerHTML = '<summary style="cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center;">ข้อความเสียงกลุ่ม</summary><p>ผู้เล่นออนไลน์ทุกคนฟังได้ อย่าบอกข้อมูลส่วนตัว (ความยาวไม่เกิน 15 วินาที และลบข้อความเก่าเกิน 24 ชั่วโมงอัตโนมัติเมื่อกดโหลด)</p><div class="btn-group"><button type="button" class="btn" id="vc-rec" aria-label="เริ่มหรือหยุดอัดเสียงข้อความกลุ่ม" style="min-height:44px;">เริ่มอัดเสียง</button> <button type="button" class="btn" id="vc-send" aria-label="ส่งข้อความเสียงกลุ่ม" style="min-height:44px;" disabled>ส่ง</button> <button type="button" class="btn" id="vc-cancel" aria-label="ยกเลิกการอัดเสียง" style="min-height:44px;" disabled>ยกเลิก</button> <button type="button" class="btn" id="vc-load" aria-label="โหลดข้อความเสียงกลุ่มและลบข้อความเก่าเกิน 24 ชั่วโมง" style="min-height:44px;">โหลดข้อความ</button> <button type="button" class="btn" id="vc-del" aria-label="ลบข้อความเสียงของฉัน" style="min-height:44px;">ลบข้อความของฉัน</button></div><p id="vc-status" role="status" aria-live="polite" aria-atomic="true"></p><ul id="vc-list" aria-label="รายการข้อความเสียงกลุ่ม"></ul>';
    (document.querySelector("main") || document.body).appendChild(box);
    var $ = function (id) { return box.querySelector("#vc-" + id); };
    var rec = null, clip = "", timer = null, cancelled = false;
    function say(t) { $("status").textContent = t; }
    function ready() { $("send").disabled = !clip; $("cancel").disabled = !clip && !rec; }
    function online(fn) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        say("คุณกำลังออฟไลน์ กรุณาเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่");
        return;
      }
      var core = window.ThaiHistoryOnline;
      if (!core) { say("ระบบออนไลน์ยังไม่พร้อม กรุณารอสักครู่หรือรีโหลดหน้าเกม"); return; }
      core.ensureAnonAuth().then(function (s) {
        if (!s || !s.localId) throw new Error("auth");
        return fn(core, s.localId, s.idToken);
      }).catch(function (err) {
        var isOff = (typeof navigator !== "undefined" && navigator.onLine === false);
        say(isOff ? "การเชื่อมต่ออินเทอร์เน็ตขาดหาย กรุณาเชื่อมต่อใหม่แล้วลองอีกครั้ง" : "ทำรายการไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตหรือสิทธิ์ใช้งาน" + (err && err.message && err.message !== "auth" ? " (" + err.message + ")" : ""));
      });
    }
    function stop() { clearTimeout(timer); if (rec && rec.state !== "inactive") rec.stop(); }
    $("rec").onclick = function () {
      if (rec) { stop(); return; }
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function" || !window.MediaRecorder) {
        say("เบราว์เซอร์หรืออุปกรณ์นี้ไม่รองรับการอัดเสียง กรุณาใช้แชตข้อความแทน");
        return;
      }
      $("rec").disabled = true;
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var opt = { audioBitsPerSecond: 32000 }, parts = [];
        if (MediaRecorder.isTypeSupported("audio/mp4")) opt.mimeType = "audio/mp4";
        rec = new MediaRecorder(stream, opt);
        cancelled = false; clip = "";
        rec.ondataavailable = function (e) { if (e && e.data && e.data.size > 0) parts.push(e.data); };
        rec.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); });
          var type = rec ? rec.mimeType : "audio/webm"; rec = null; $("rec").textContent = "เริ่มอัดเสียง";
          if (cancelled) { say("ยกเลิกการอัดเสียงแล้ว"); ready(); return; }
          var fr = new FileReader();
          fr.onerror = function () {
            clip = "";
            say("อ่านไฟล์เสียงที่อัดไม่สำเร็จ กรุณาลองอัดใหม่อีกครั้ง");
            ready();
          };
          fr.onload = function () {
            var res = String(fr.result || "");
            if (res.length > LIMIT || !/^data:audio\//.test(res)) {
              clip = "";
              say("ไฟล์เสียงใหญ่เกินขีดจำกัดแผนฟรี (สูงสุด 195 กิโลไบต์) กรุณาพูดให้สั้นลงครับ");
            } else {
              clip = res;
              say("อัดเสียงเสร็จแล้ว กดปุ่มส่งหรือยกเลิก");
            }
            ready();
          };
          fr.readAsDataURL(new Blob(parts, { type: type }));
        };
        rec.start();
        $("rec").disabled = false; $("rec").textContent = "หยุดอัดเสียง"; ready();
        say("กำลังอัดเสียง พูดได้สูงสุด 15 วินาที กดปุ่มเดิมเพื่อหยุด");
        timer = setTimeout(stop, 15000);
      }).catch(function (err) {
        $("rec").disabled = false;
        var eName = (err && err.name) ? String(err.name) : "";
        if (eName === "NotAllowedError" || eName === "PermissionDeniedError") {
          say("ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน กรุณาเปิดสิทธิ์ไมโครโฟนในตั้งค่าเบราว์เซอร์แล้วลองใหม่");
        } else if (eName === "NotFoundError" || eName === "DevicesNotFoundError") {
          say("ไม่พบไมโครโฟนบนอุปกรณ์นี้ กรุณาตรวจสอบอุปกรณ์เสียง");
        } else if (eName === "NotReadableError") {
          say("ไมโครโฟนกำลังถูกใช้งานโดยแอปอื่น กรุณาปิดแอปอื่นแล้วลองใหม่");
        } else {
          say("ไม่สามารถเปิดไมโครโฟนได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง");
        }
      });
    };
    $("cancel").onclick = function () {
      if (rec) { cancelled = true; stop(); } else { clip = ""; say("ยกเลิกแล้ว"); ready(); }
    };
    $("send").onclick = function () {
      var audio = clip;
      if (!audio) return;
      if (audio.length > LIMIT || !/^data:audio\//.test(audio)) {
        clip = ""; ready();
        say("ไฟล์เสียงใหญ่เกินขีดจำกัดที่อนุญาต กรุณาอัดใหม่ให้สั้นลง");
        return;
      }
      $("send").disabled = true;
      online(function (core, uid, tok) {
        var name = "";
        try { name = localStorage.getItem("th_online_alias_v1") || ""; } catch (_) {}
        return core.fbPut("voice_messages/" + uid, { name: (name || "ผู้เล่น").slice(0, 40), audio: audio, ts: Date.now() }, tok).then(function () {
          clip = ""; ready(); say("ส่งข้อความเสียงเรียบร้อยแล้ว");
        });
      });
      setTimeout(ready, 3000);
    };
    $("load").onclick = function () {
      say("กำลังโหลดและตรวจสอบข้อความเก่า...");
      online(function (core, uid, tok) {
        return core.fbGet("voice_messages", tok).then(function (all) {
          var now = Date.now();
          var validItems = [];
          var deleteTasks = [];
          var expiredCount = 0;
          Object.keys(all || {}).forEach(function (k) {
            var m = all[k];
            var ts = (m && typeof m.ts === "number") ? m.ts : Number(m && m.ts);
            var isExpired = !m || !isFinite(ts) || ts <= 0 || (now - ts) > MAX_AGE_MS;
            if (isExpired) {
              expiredCount++;
              deleteTasks.push(
                core.fbPut("voice_messages/" + encodeURIComponent(k), null, tok).catch(function () { return false; })
              );
              return;
            }
            if (/^data:audio\//.test(String(m.audio || ""))) {
              validItems.push(m);
            }
          });
          var items = validItems.sort(function (a, b) { return Number(b.ts) - Number(a.ts); }).slice(0, 10);
          $("list").textContent = "";
          items.forEach(function (m) {
            var li = document.createElement("li"), p = document.createElement("p"), au = document.createElement("audio");
            p.textContent = String(m.name || "ผู้เล่น") + " เวลา " + new Date(m.ts).toLocaleString("th-TH");
            au.controls = true; au.src = m.audio; au.setAttribute("aria-label", "ข้อความเสียงจาก " + String(m.name || "ผู้เล่น"));
            li.appendChild(p); li.appendChild(au); $("list").appendChild(li);
          });
          var cleanupNote = expiredCount > 0 ? " (ลบข้อความเก่าเกิน 24 ชั่วโมงอัตโนมัติ " + expiredCount + " รายการ)" : "";
          say((items.length ? "มี " + items.length + " ข้อความ" : "ยังไม่มีข้อความ") + cleanupNote);
          if (deleteTasks.length) {
            return Promise.all(deleteTasks);
          }
        });
      });
    };
    $("del").onclick = function () {
      online(function (core, uid, tok) {
        return core.fbPut("voice_messages/" + uid, null, tok).then(function () { say("ลบข้อความของคุณแล้ว กดโหลดข้อความเพื่อดูรายการใหม่"); });
      });
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
