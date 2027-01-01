/* THAI HISTORY – LIFE THROUGH TIME (v30.0.0)
 * Mini-game: ทายปีประวัติศาสตร์ (Daily Historical Year Quiz)
 * Accessible for screen readers (VoiceOver / NVDA / TalkBack) & sighted themes.
 */
(function () {
  "use strict";

  var VERSION = "30.0.0";

  var QUESTIONS = [
    {
      id: "ayutthaya_founded",
      prompt: "เหตุการณ์ 'สถาปนากรุงศรีอยุธยา' เกิดขึ้นในปี พ.ศ. ใด?",
      answer: "พ.ศ. 1893",
      choices: ["พ.ศ. 1792", "พ.ศ. 1893", "พ.ศ. 1991"]
    },
    {
      id: "ayutthaya_fall_2",
      prompt: "เหตุการณ์ 'เสียกรุงศรีอยุธยาครั้งที่ 2' เกิดขึ้นในปี พ.ศ. ใด?",
      answer: "พ.ศ. 2310",
      choices: ["พ.ศ. 2112", "พ.ศ. 2310", "พ.ศ. 2325"]
    },
    {
      id: "rattanakosin_founded",
      prompt: "เหตุการณ์ 'สถาปนากรุงรัตนโกสินทร์' เกิดขึ้นในปี พ.ศ. ใด?",
      answer: "พ.ศ. 2325",
      choices: ["พ.ศ. 2310", "พ.ศ. 2325", "พ.ศ. 2352"]
    },
    {
      id: "bowring_treaty",
      prompt: "เหตุการณ์ 'ทำสนธิสัญญาเบาว์ริง' เกิดขึ้นในปี พ.ศ. ใด?",
      answer: "พ.ศ. 2398",
      choices: ["พ.ศ. 2369", "พ.ศ. 2398", "พ.ศ. 2411"]
    },
    {
      id: "siamese_revolution_2475",
      prompt: "เหตุการณ์ 'เปลี่ยนแปลงการปกครอง' เกิดขึ้นในปี พ.ศ. ใด?",
      answer: "พ.ศ. 2475",
      choices: ["พ.ศ. 2453", "พ.ศ. 2475", "พ.ศ. 2489"]
    },
    {
      id: "thonburi_founded",
      prompt: "เหตุการณ์ 'สถาปนากรุงธนบุรีเป็นราชธานี' เกิดขึ้นในปี พ.ศ. ใด?",
      answer: "พ.ศ. 2310",
      choices: ["พ.ศ. 2310", "พ.ศ. 2315", "พ.ศ. 2325"]
    }
  ];

  var currentIndex = 0;
  var streak = 0;
  var WHY = {
    ayutthaya_founded: "พระเจ้าอู่ทองทรงสถาปนากรุงศรีอยุธยาเป็นราชธานี",
    ayutthaya_fall_2: "กรุงศรีอยุธยาเสียแก่กองทัพพม่า",
    rattanakosin_founded: "รัชกาลที่ 1 ทรงย้ายราชธานีมาฝั่งตะวันออกของแม่น้ำเจ้าพระยา",
    bowring_treaty: "สยามทำกับอังกฤษในสมัยรัชกาลที่ 4 และเปิดการค้าเสรีมากขึ้น",
    siamese_revolution_2475: "คณะราษฎรเปลี่ยนการปกครองเป็นระบอบที่พระมหากษัตริย์อยู่ใต้รัฐธรรมนูญ",
    thonburi_founded: "สมเด็จพระเจ้าตากสินทรงตั้งกรุงธนบุรีหลังกอบกู้เอกราช"
  };
  var answeredCurrent = false;

  function playFeedbackSfx(isCorrect) {
    try {
      var audio = (typeof window !== "undefined")
        ? (window.THRealAudio || window.ThaiHistoryRealAudio)
        : null;
      if (!audio) return;
      var sfxKey = isCorrect ? "levelup" : "drum_hit";
      if (typeof audio.playRealSfx === "function") {
        audio.playRealSfx(sfxKey, { volume: 0.75 });
      } else if (typeof audio.play === "function") {
        audio.play(sfxKey, { volume: 0.75 });
      }
    } catch (_) {}
  }

  function renderQuestion(focusFirstChoice) {
    if (typeof document === "undefined") return;
    var qEl = document.getElementById("dy-q");
    var aEl = document.getElementById("dy-a");
    var rEl = document.getElementById("dy-r");
    if (!qEl || !aEl || !rEl) return;

    var item = QUESTIONS[currentIndex];
    answeredCurrent = false;
    qEl.textContent = "ข้อ " + (currentIndex + 1) + "/" + QUESTIONS.length + ": " + item.prompt;
    rEl.textContent = "";

    aEl.innerHTML = "";
    var firstBtn = null;
    var choices = item.choices.slice().sort(function () { return Math.random() - 0.5; });
    for (var i = 0; i < choices.length; i++) {
      (function (choiceText, idx) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn";
        btn.style.minHeight = "44px";
        btn.textContent = choiceText;
        btn.setAttribute("aria-label", "เลือกคำตอบ " + choiceText + " สำหรับคำถาม " + item.prompt);
        btn.addEventListener("click", function () {
          if (answeredCurrent) return;
          answeredCurrent = true;
          var isCorrect = choiceText === item.answer;
          var allBtns = aEl.querySelectorAll("button");
          for (var j = 0; j < allBtns.length; j++) {
            allBtns[j].setAttribute("aria-disabled", "true");
          }
          if (isCorrect) {
            streak += 1;
            rEl.textContent = "ถูกต้อง! " + item.answer + " (ตอบถูกต่อเนื่อง " + streak + " ข้อ)";
            playFeedbackSfx(true);
          } else {
            streak = 0;
            rEl.textContent = "ยังไม่ถูก คำตอบที่ถูกต้องคือ " + item.answer + " (ตอบถูกต่อเนื่อง 0 ข้อ)";
            playFeedbackSfx(false);
          }
          if (WHY[item.id]) rEl.textContent += " เกร็ดความรู้: " + WHY[item.id];
          if (typeof window !== "undefined" && typeof window.announce === "function") {
            window.announce(rEl.textContent, "polite");
          }
          var share = document.createElement("button");
          share.type = "button";
          share.className = "btn";
          share.style.minHeight = "44px";
          share.textContent = "ท้าเพื่อนเล่น";
          share.setAttribute("aria-label", "ท้าเพื่อนเล่นมินิเกมทายปีประวัติศาสตร์");
          share.addEventListener("click", function () {
            var text = "ฉันตอบประวัติศาสตร์ไทยถูกต่อเนื่อง " + streak + " ข้อ มาลองกัน " + location.href.split("#")[0];
            if (navigator.share) navigator.share({ text: text }).catch(function () {});
            else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { rEl.textContent = "คัดลอกข้อความแล้ว"; if (typeof window.announce === "function") window.announce(rEl.textContent, "polite"); }, function () { rEl.textContent = text; if (typeof window.announce === "function") window.announce(text, "polite"); });
            else { rEl.textContent = text; if (typeof window.announce === "function") window.announce(text, "polite"); }
          });
          aEl.appendChild(share);
          var nextBtn = document.getElementById("dy-n");
          if (nextBtn && typeof nextBtn.focus === "function") {
            try { nextBtn.focus({ preventScroll: true }); } catch (_) { try { nextBtn.focus(); } catch (__) {} }
          }
        });
        aEl.appendChild(btn);
        if (idx === 0) firstBtn = btn;
      })(choices[i], i);
    }

    if (focusFirstChoice && firstBtn && typeof firstBtn.focus === "function") {
      try { firstBtn.focus(); } catch (_) {}
    }
  }

  function nextQuestion() {
    currentIndex = (currentIndex + 1) % QUESTIONS.length;
    renderQuestion(true);
  }

  function mountWidget() {
    if (typeof document === "undefined") return null;
    if (document.getElementById("daily-year-card")) return document.getElementById("daily-year-card");

    var container = document.getElementById("th-minigames-hub");
    if (!container) return null;

    var details = document.createElement("details");
    details.id = "daily-year-card";
    details.className = "card";
    var postHub = document.getElementById("post-login-hub");
    if (postHub && (postHub.hidden || postHub.classList.contains("hidden"))) {
      details.classList.add("hidden");
      details.setAttribute("hidden", "");
      details.setAttribute("aria-hidden", "true");
    }

    var summary = document.createElement("summary");
    summary.textContent = "มินิเกม: ทายปีประวัติศาสตร์";
    summary.style.minHeight = "44px";
    summary.style.cursor = "pointer";
    summary.style.fontWeight = "700";
    summary.style.display = "flex";
    summary.style.alignItems = "center";
    details.appendChild(summary);

    var bodyWrap = document.createElement("div");
    bodyWrap.style.marginTop = "12px";

    var qEl = document.createElement("p");
    qEl.id = "dy-q";
    qEl.style.fontWeight = "700";
    qEl.style.marginBottom = "10px";
    bodyWrap.appendChild(qEl);

    var aEl = document.createElement("div");
    aEl.id = "dy-a";
    aEl.className = "btn-group";
    aEl.setAttribute("role", "group");
    aEl.setAttribute("aria-labelledby", "dy-q");
    aEl.style.marginBottom = "12px";
    bodyWrap.appendChild(aEl);

    var rEl = document.createElement("p");
    rEl.id = "dy-r";
    rEl.style.minHeight = "1.5em";
    rEl.style.fontWeight = "700";
    rEl.style.marginBottom = "12px";
    bodyWrap.appendChild(rEl);

    var actionGroup = document.createElement("div");
    actionGroup.className = "btn-group";

    var nBtn = document.createElement("button");
    nBtn.id = "dy-n";
    nBtn.type = "button";
    nBtn.className = "btn btn-primary";
    nBtn.style.minHeight = "44px";
    nBtn.textContent = "ข้อต่อไป";
    nBtn.setAttribute("aria-label", "ไปยังคำถามทายปีประวัติศาสตร์ข้อต่อไป");
    nBtn.addEventListener("click", nextQuestion);
    actionGroup.appendChild(nBtn);

    var closeBtn = document.createElement("button");
    closeBtn.id = "dy-close";
    closeBtn.type = "button";
    closeBtn.className = "btn";
    closeBtn.style.minHeight = "44px";
    closeBtn.textContent = "ปิดมินิเกมทายปี";
    closeBtn.setAttribute("aria-label", "ปิดมินิเกมทายปีประวัติศาสตร์และคืนโฟกัสกลับไปยังหัวข้อ");
    var closeAndRestoreFocus = function () {
      details.open = false;
      try { summary.focus({ preventScroll: true }); } catch (_) { try { summary.focus(); } catch (__) {} }
    };
    closeBtn.addEventListener("click", closeAndRestoreFocus);
    details.addEventListener("keydown", function (ev) {
      if (ev && ev.key === "Escape" && details.open) {
        ev.preventDefault();
        closeAndRestoreFocus();
      }
    });
    actionGroup.appendChild(closeBtn);
    bodyWrap.appendChild(actionGroup);

    details.appendChild(bodyWrap);
    container.appendChild(details);

    renderQuestion(false);
    return details;
  }

  var api = {
    VERSION: VERSION,
    QUESTIONS: QUESTIONS,
    getState: function () {
      return { currentIndex: currentIndex, streak: streak, answeredCurrent: answeredCurrent };
    },
    renderQuestion: renderQuestion,
    nextQuestion: nextQuestion,
    mountWidget: mountWidget
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryDailyYear = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountWidget);
      } else {
        mountWidget();
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
