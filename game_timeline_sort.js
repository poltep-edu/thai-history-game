/* เกมเรียงเหตุการณ์: เลือกจากเก่าสุดไปใหม่สุด */
(function () {
  "use strict";
  var EV = [["ประดิษฐ์ลายสือไทยตามศิลาจารึกหลักที่ 1", 1826], ["สถาปนากรุงศรีอยุธยา", 1893], ["สมเด็จพระนเรศวรทรงทำยุทธหัตถี", 2135], ["สถาปนากรุงรัตนโกสินทร์", 2325], ["ทำสนธิสัญญาเบาว์ริง", 2398], ["ประกาศเลิกทาสเด็ดขาด (พระราชบัญญัติเลิกทาส ร.ศ. 124)", 2448], ["เปลี่ยนแปลงการปกครอง", 2475]];
  function mix(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function init() {
    if (document.getElementById("timeline-sort-card")) return;
    var host = document.getElementById("th-minigames-hub");
    if (!host) return;
    var box = document.createElement("details");
    box.id = "timeline-sort-card";
    box.className = "card";
    var postHub = document.getElementById("post-login-hub");
    if (postHub && (postHub.hidden || postHub.classList.contains("hidden"))) {
      box.classList.add("hidden");
      box.setAttribute("hidden", "");
      box.setAttribute("aria-hidden", "true");
    }
    box.innerHTML = '<summary style="cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center;">เกมเรียงเหตุการณ์ประวัติศาสตร์</summary><p>เลือกเหตุการณ์จากเก่าสุดไปใหม่สุด</p><div id="ts-a" role="group" aria-label="ตัวเลือกเหตุการณ์ประวัติศาสตร์ให้เรียงลำดับ"></div><p id="ts-r" tabindex="-1"></p><div class="btn-group"><button type="button" class="btn btn-primary" id="ts-n" style="min-height:44px;" aria-label="เริ่มเกมเรียงเหตุการณ์ประวัติศาสตร์รอบใหม่">เริ่มรอบใหม่</button> <button type="button" class="btn" id="ts-close" style="min-height:44px;" aria-label="ปิดเกมเรียงเหตุการณ์ประวัติศาสตร์และคืนโฟกัสกลับไปยังหัวข้อ">ปิดมินิเกม</button></div>';
    host.appendChild(box);
    var summaryEl = box.querySelector("summary");
    var a = box.querySelector("#ts-a"), r = box.querySelector("#ts-r"), nextBtn = box.querySelector("#ts-n"), closeBtn = box.querySelector("#ts-close");
    function closeAndRestoreFocus() {
      box.open = false;
      if (summaryEl && typeof summaryEl.focus === "function") {
        try { summaryEl.focus({ preventScroll: true }); } catch (_) { try { summaryEl.focus(); } catch (__) {} }
      }
    }
    if (closeBtn) closeBtn.onclick = closeAndRestoreFocus;
    box.addEventListener("keydown", function (ev) {
      if (ev && ev.key === "Escape" && box.open) {
        ev.preventDefault();
        closeAndRestoreFocus();
      }
    });
    function round() {
      var set = mix(EV.slice()).slice(0, 4), order = set.slice().sort(function (x, y) { return x[1] - y[1]; }), n = 0, miss = 0;
      a.textContent = ""; r.textContent = "";
      set.forEach(function (ev) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "btn"; b.style.minHeight = "44px"; b.style.margin = "4px"; b.textContent = ev[0];
        b.setAttribute("aria-label", "เลือกเหตุการณ์ " + ev[0]);
        b.onclick = function () {
          if (b.getAttribute("aria-disabled") === "true" || n >= order.length) return;
          if (ev !== order[n]) { miss++; r.textContent = "ยังไม่ใช่ มีเหตุการณ์ที่เก่ากว่านี้"; if (typeof window.announce === "function") window.announce(r.textContent, "polite"); return; }
          n++;
          b.setAttribute("aria-disabled", "true");
          b.textContent = n + ". " + ev[0] + " พ.ศ. " + ev[1];
          b.setAttribute("aria-label", "เรียงลำดับที่ " + n + " แล้ว " + ev[0] + " พ.ศ. " + ev[1]);
          if (n < order.length) {
            r.textContent = "ถูกต้อง พ.ศ. " + ev[1] + " เลือกลำดับต่อไป";
            if (typeof window.announce === "function") window.announce(r.textContent, "polite");
          } else {
            r.textContent = "เรียงครบแล้ว ตอบพลาด " + miss + " ครั้ง ลองอธิบายว่าเหตุการณ์ใดส่งผลต่อกันอย่างไร";
            if (typeof window.announce === "function") window.announce(r.textContent, "polite");
            if (nextBtn && typeof nextBtn.focus === "function") {
              try { nextBtn.focus({ preventScroll: true }); } catch (_) { try { nextBtn.focus(); } catch (__) {} }
            }
          }
        };
        a.appendChild(b);
      });
    }
    nextBtn.onclick = function () { round(); if (a.firstChild && typeof a.firstChild.focus === "function") a.firstChild.focus(); };
    round();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
