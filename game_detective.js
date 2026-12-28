/* ภารกิจทีมสืบคดีประวัติศาสตร์: 3 บทบาท ถือหลักฐานคนละชิ้น */
(function () {
  "use strict";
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
    var box = document.createElement("details");
    box.className = "card";
    box.innerHTML = '<summary>ภารกิจทีมสืบคดีประวัติศาสตร์</summary><p>เล่น 3 คน ใช้รหัสห้องเดียวกัน แต่เลือกบทบาทต่างกัน เล่าหลักฐานของตนให้ทีมฟังแล้วช่วยกันสรุป</p><label>รหัสห้อง 6 ตัว <input id="dt-code" maxlength="6" autocomplete="off" autocapitalize="characters"></label> <button type="button" class="btn" id="dt-new">สร้างรหัสใหม่</button> <button type="button" class="btn" id="dt-share">ชวนเพื่อน</button><p><label>บทบาท <select id="dt-role"><option value="0">นักจดหมายเหตุ</option><option value="1">นักสำรวจ</option><option value="2">นักวิเคราะห์</option></select></label> <button type="button" class="btn" id="dt-open">เปิดหลักฐาน</button></p><p id="dt-clue" tabindex="-1"></p><div id="dt-game" hidden><label>บันทึกถึงทีม <input id="dt-note" maxlength="200"></label> <button type="button" class="btn" id="dt-send">ส่งบันทึก</button> <button type="button" class="btn" id="dt-load">อ่านบันทึกทีม</button><ul id="dt-list"></ul><p id="dt-q">ทีมสรุปว่าหลักฐานชี้ไปที่เรื่องใด</p><div id="dt-ans" role="group" aria-labelledby="dt-q"></div></div><p id="dt-status" role="status"></p>';
    (document.querySelector("main") || document.body).appendChild(box);
    var $ = function (id) { return box.querySelector("#dt-" + id); };
    var room = "", role = 0;
    function say(t) { $("status").textContent = t; }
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
    $("load").onclick = function () {
      online(function (core, uid, tok) {
        return core.fbGet("detective_rooms/" + room, tok).then(function (all) {
          var names = ["นักจดหมายเหตุ", "นักสำรวจ", "นักวิเคราะห์"];
          $("list").textContent = "";
          var items = Object.keys(all || {}).map(function (k) { return all[k]; });
          items.forEach(function (m) {
            var li = document.createElement("li");
            li.textContent = names[m.role] + ": " + m.note;
            $("list").appendChild(li);
          });
          say("มีบันทึกจากทีม " + items.length + " ข้อความ");
        });
      });
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
