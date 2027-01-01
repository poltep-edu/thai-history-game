/* ข้อความเสียงกลุ่ม: ผู้เล่นละ 1 ข้อความล่าสุด ยาวไม่เกิน 15 วินาที (ลบอัตโนมัติฝั่งไคลเอนต์เมื่อเก่าเกิน 24 ชั่วโมง) */
(function () {
  "use strict";
  var LIMIT = 195000;
  var MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 ชั่วโมง
  function init() {
    if (document.getElementById("voice-chat-card")) return;
    var host = document.getElementById("th-minigames-hub");
    if (!host) return;
    var box = document.createElement("details");
    box.id = "voice-chat-card";
    box.className = "card";
    var postHub = document.getElementById("post-login-hub");
    if (postHub && (postHub.hidden || postHub.classList.contains("hidden"))) {
      box.classList.add("hidden");
      box.setAttribute("hidden", "");
      box.setAttribute("aria-hidden", "true");
    }
    box.innerHTML = '<summary style="cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center;">ข้อความเสียงกลุ่ม</summary><p>ผู้เล่นออนไลน์ทุกคนฟังได้ อย่าบอกข้อมูลส่วนตัว (ความยาวไม่เกิน 15 วินาที และลบข้อความเก่าเกิน 24 ชั่วโมงอัตโนมัติเมื่อกดโหลด)</p><div class="btn-group"><button type="button" class="btn" id="vc-rec" aria-label="เริ่มหรือหยุดอัดเสียงข้อความกลุ่ม" style="min-height:44px;">เริ่มอัดเสียง</button> <button type="button" class="btn" id="vc-send" aria-label="ส่งข้อความเสียงกลุ่ม" aria-disabled="true" style="min-height:44px;">ส่ง</button> <button type="button" class="btn" id="vc-cancel" aria-label="ยกเลิกการอัดเสียง" aria-disabled="true" style="min-height:44px;">ยกเลิก</button> <button type="button" class="btn" id="vc-load" aria-label="โหลดข้อความเสียงกลุ่มและลบข้อความเก่าเกิน 24 ชั่วโมง" style="min-height:44px;">โหลดข้อความ</button> <button type="button" class="btn" id="vc-del" aria-label="ลบข้อความเสียงของฉัน" style="min-height:44px;">ลบข้อความของฉัน</button> <button type="button" class="btn" id="vc-close" aria-label="ปิดหน้าต่างข้อความเสียงกลุ่มและคืนโฟกัสกลับไปยังหัวข้อ" style="min-height:44px;">ปิด</button></div><p id="vc-status"></p><ul id="vc-list" aria-label="รายการข้อความเสียงกลุ่ม"></ul>';
    host.appendChild(box);
    var summaryEl = box.querySelector("summary");
    var $ = function (id) { return box.querySelector("#vc-" + id); };
    var rec = null, clip = "", timer = null, cancelled = false, recBusy = false, sendBusy = false;
    function focusSafe(el) {
      if (el && typeof el.focus === "function") {
        try { el.focus({ preventScroll: true }); } catch (_) { try { el.focus(); } catch (__) {} }
      }
    }
    function closeAndRestoreFocus() {
      if (rec) { cancelled = true; stop(); }
      box.open = false;
      focusSafe(summaryEl);
    }
    if ($("close")) $("close").onclick = closeAndRestoreFocus;
    box.addEventListener("keydown", function (ev) {
      if (ev && ev.key === "Escape" && box.open) {
        ev.preventDefault();
        closeAndRestoreFocus();
      }
    });
    function say(t) { $("status").textContent = t; if (t && typeof window.announce === "function") window.announce(t, "polite"); }
    function setAriaDisabled(btn, flag) {
      if (!btn) return;
      if (flag) btn.setAttribute("aria-disabled", "true");
      else btn.removeAttribute("aria-disabled");
    }
    function ready() {
      setAriaDisabled($("send"), !clip || sendBusy);
      setAriaDisabled($("cancel"), !clip && !rec);
    }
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
      if (recBusy) return;
      if (rec) { stop(); return; }
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function" || !window.MediaRecorder) {
        say("เบราว์เซอร์หรืออุปกรณ์นี้ไม่รองรับการอัดเสียง กรุณาใช้แชตข้อความแทน");
        return;
      }
      recBusy = true;
      setAriaDisabled($("rec"), true);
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
        recBusy = false;
        setAriaDisabled($("rec"), false);
        $("rec").textContent = "หยุดอัดเสียง"; ready();
        say("กำลังอัดเสียง พูดได้สูงสุด 15 วินาที กดปุ่มเดิมเพื่อหยุด");
        timer = setTimeout(stop, 15000);
      }).catch(function (err) {
        recBusy = false;
        setAriaDisabled($("rec"), false);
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
      if (!clip && !rec) { say("ยังไม่มีเสียงที่อัดไว้ให้ยกเลิกครับ"); return; }
      if (rec) { cancelled = true; stop(); } else { clip = ""; say("ยกเลิกแล้ว"); ready(); }
      focusSafe($("rec"));
    };
    $("send").onclick = function () {
      if (sendBusy) return;
      var audio = clip;
      if (!audio) { say("กรุณากดเริ่มอัดเสียงก่อนส่งข้อความเสียงครับ"); return; }
      if (audio.length > LIMIT || !/^data:audio\//.test(audio)) {
        clip = ""; ready();
        say("ไฟล์เสียงใหญ่เกินขีดจำกัดที่อนุญาต กรุณาอัดใหม่ให้สั้นลง");
        focusSafe($("rec"));
        return;
      }
      sendBusy = true;
      ready();
      online(function (core, uid, tok) {
        var name = "";
        try { name = localStorage.getItem("th_online_alias_v1") || ""; } catch (_) {}
        return core.fbPut("voice_messages/" + uid, { name: (name || "ผู้เล่น").slice(0, 40), audio: audio, ts: Date.now() }, tok).then(function () {
          clip = ""; sendBusy = false; ready(); say("ส่งข้อความเสียงเรียบร้อยแล้ว");
          focusSafe($("load"));
        });
      });
      setTimeout(function () { sendBusy = false; ready(); }, 3000);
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
