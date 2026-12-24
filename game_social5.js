/* THAI HISTORY – LIFE THROUGH TIME (v11.3 Modular 5-Strand Social Studies Engine)
 * Integrates all 5 Thai Social Studies Strands (B.E. 2551 / Revised B.E. 2560 Geography)
 * Blind-First & VoiceOver/NVDA Accessible: Linear UI, Plain Thai, Clock-Face Spatial Audio
 */
(function () {
  "use strict";

  function getEl(id) { return document.getElementById(id); }

  function announceSR(msg) {
    if (!msg) return;
    if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
      window.ThaiHistoryAnnouncer.announce(String(msg), "result");
      return;
    }
    if (typeof window !== "undefined" && typeof window.announce === "function") {
      try { window.announce(String(msg), "result"); return; } catch (_) {}
    }
  }

  function playSfx(type) {
    try {
      if (window.AudioEngine && typeof window.AudioEngine.playCue === "function") {
        window.AudioEngine.playCue(type);
      }
    } catch (e) {}
  }

  function playPan(pan, freq, dur) {
    try {
      if (window.AudioEngine && typeof window.AudioEngine.playSpatialTone === "function") {
        window.AudioEngine.playSpatialTone(pan, freq, dur || 0.25);
      }
    } catch (e) {}
  }

  function addSocialScore(strandKey, pts) {
    var prog = {};
    try { prog = JSON.parse(localStorage.getItem("th_social5_progress_v1") || "{}"); } catch (e) {}
    prog[strandKey] = (Number(prog[strandKey]) || 0) + (pts || 10);
    try { localStorage.setItem("th_social5_progress_v1", JSON.stringify(prog)); } catch (e) {}
    try {
      if (window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline.incrementStat === "function") {
        window.ThaiHistoryOnline.incrementStat(pts || 10);
      }
    } catch (e) {}
    renderMasterySummary();
  }

  function renderMasterySummary() {
    var el = getEl("social5-mastery-summary");
    if (!el) return;
    var p = {};
    try { p = JSON.parse(localStorage.getItem("th_social5_progress_v1") || "{}"); } catch (e) {}
    el.textContent =
      "คะแนนสะสม 5 สาระ: " +
      "1. ศาสนา " + (p.religion || 0) + " | " +
      "2. พลเมือง " + (p.civics || 0) + " | " +
      "3. เศรษฐศาสตร์ " + (p.econ || 0) + " | " +
      "4. ประวัติศาสตร์ " + (p.history || 0) + " | " +
      "5. ภูมิศาสตร์ " + (p.geo || 0);
  }

  // =========================================================================
  // STRAND 1: ศาสนา ศีลธรรม จริยธรรม (Moral Compass & Multi-Faith)
  // =========================================================================
  var RELIGION_CASES = [
    {
      title: "ด่านที่ 1: สังคหวัตถุ 4 ในชุมชนตลาดน้ำอยุธยา",
      scene: "เพื่อนบ้านร้านข้างๆ ประสบเหตุไฟไหม้เรือนและขาดแคลนข้าวสาร คุณมีข้าวสารสำรองอยู่พอสมควร จะเลือกปฏิบัติอย่างไร?",
      opts: [
        { text: "แบ่งปันข้าวสารและช่วยซ่อมเรือนด้วยความเต็มใจ (ทาน และ อัตถจริยา)", ok: true, msg: "ยอดเยี่ยม! ตรงกับหลักสังคหวัตถุ 4 ข้อทาน (การให้) และอัตถจริยา (การบำเพ็ญประโยชน์) ช่วยให้ชุมชนอยู่ร่วมกันอย่างสงบสุข (+25 คะแนนศาสนา)" },
        { text: "พูดจาปลอบใจแต่ขึ้นราคาข้าวสารเป็นสองเท่าเพราะเห็นว่าเขาจำเป็นต้องซื้อ", ok: false, msg: "การฉวยโอกาสในยามทุกข์ขัดต่อหลักเมตตาและศีลธรรมทางการค้า ลองพิจารณาหลักสังคหวัตถุ 4 ใหม่อีกครั้งนะครับ (+5 คะแนน)" }
      ]
    },
    {
      title: "ด่านที่ 2: พหุวัฒนธรรม 5 ศาสนาในสังคมไทย",
      scene: "เพื่อนร่วมชั้นที่นับถือศาสนาอิสลามมาร่วมงานเลี้ยงกลุ่มที่บ้านคุณ คุณควรเตรียมอาหารและปฏิบัติตัวอย่างไรให้เหมาะสม?",
      opts: [
        { text: "จัดเตรียมอาหารฮาลาลที่ไม่มีเนื้อหมูและแยกภาชนะให้ชัดเจนด้วยความเคารพ", ok: true, msg: "ถูกต้องและน่ายกย่อง! การเคารพหลักปฏิบัติของศาสนาอื่นคือหัวใจของการอยู่ร่วมกันในสังคมพหุวัฒนธรรมไทย (+25 คะแนนศาสนา)" },
        { text: "ทำอาหารตามใจเราทั้งหมดแล้วบอกให้เพื่อนเขี่ยเนื้อหมูออกเอง", ok: false, msg: "ไม่เหมาะสมครับ ตามหลักศาสนาอิสลามอาหารที่ปนเปื้อนสิ่งที่ต้องห้ามไม่สามารถรับประทานได้ การใส่ใจรายละเอียดช่วยสร้างมิตรภาพที่ยั่งยืน (+5 คะแนน)" }
      ]
    },
    {
      title: "ด่านที่ 3: อริยสัจ 4 แก้ปัญหาชีวิตอย่างมีเหตุผล",
      scene: "คุณสอบวิชาสังคมศึกษาได้คะแนนน้อยกว่าที่ตั้งใจไว้ หากใช้หลักอริยสัจ 4 (ทุกข์ สมุทัย นิโรธ มรรค) ควรเริ่มทำสิ่งใดเป็นลำดับแรก?",
      opts: [
        { text: "ยอมรับผลสอบตามจริง (ทุกข์) แล้ววิเคราะห์หาสาเหตุว่าอ่านบทไหนยังไม่เข้าใจ (สมุทัย) เพื่อวางแผนแก้ไข (มรรค)", ok: true, msg: "เฉียบขาด! นี่คือการใช้หลักอริยสัจ 4 แบบกระบวนการคิดเชิงเหตุผลในชีวิตประจำวันอย่างแท้จริง (+25 คะแนนศาสนา)" },
        { text: "โทษว่าข้อสอบยากเกินไปและเลิกอ่านหนังสือวิชานี้ไปเลย", ok: false, msg: "การไม่หาสาเหตุ (สมุทัย) และไม่ลงมือแก้ (มรรค) จะทำให้ปัญหาเดิมกลับมาซ้ำอีกครับ (+5 คะแนน)" }
      ]
    }
  ];
  var relIdx = 0;

  function renderReligionCase() {
    var c = RELIGION_CASES[relIdx % RELIGION_CASES.length];
    var titleEl = getEl("s5-rel-title");
    var sceneEl = getEl("s5-rel-scene");
    var optsEl = getEl("s5-rel-opts");
    var fbEl = getEl("s5-rel-fb");
    if (titleEl) titleEl.textContent = c.title;
    if (sceneEl) sceneEl.textContent = c.scene;
    if (fbEl) fbEl.textContent = "";
    if (!optsEl) return;
    optsEl.innerHTML = "";
    c.opts.forEach(function (o, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-block";
      b.textContent = (i + 1) + ". " + o.text;
      b.addEventListener("click", function () {
        playSfx(o.ok ? "win" : "choice");
        addSocialScore("religion", o.ok ? 25 : 5);
        if (fbEl) fbEl.textContent = o.msg;
        announceSR(o.msg);
      });
      optsEl.appendChild(b);
    });
  }

  // =========================================================================
  // STRAND 2: หน้าที่พลเมือง กฎหมาย และต้านทุจริต (Civics & Anti-Corruption)
  // =========================================================================
  var CIVICS_CASES = [
    {
      title: "เคสที่ 1: ด่านต้านโกง — แยกผลประโยชน์ส่วนตัวกับส่วนรวม",
      scene: "คุณได้รับมอบหมายให้เป็นเจ้าหน้าที่ตรวจรับงานสร้างทางลาดสำหรับคนพิการในโรงเรียน ผู้รับเหมาแอบยื่นซองเงินให้เพื่อให้คุณเซ็นรับงานทั้งที่ทางลาดชันเกินมาตรฐาน",
      opts: [
        { text: "ปฏิเสธซองเงินทันที บันทึกข้อบกพร่อง และสั่งให้แก้ไขความลาดชันตามมาตรฐานความปลอดภัย", ok: true, msg: "ยอดเยี่ยม! นี่คือจิตพอเพียงต้านทุจริต การยึดผลประโยชน์ส่วนรวมและความปลอดภัยของคนพิการต้องมาก่อนผลประโยชน์ส่วนตัว (+25 คะแนนพลเมือง)" },
        { text: "รับเงินไว้เพราะเห็นว่างานใกล้เสร็จแล้ว คงไม่มีใครเดือดร้อน", ok: false, msg: "ผิดทั้งกฎหมายและจริยธรรมครับ ทางลาดที่ไม่ได้มาตรฐานอาจทำให้ผู้ใช้รถเข็นหรือคนตาบอดเกิดอุบัติเหตุร้ายแรงได้ (+5 คะแนน)" }
      ]
    },
    {
      title: "เคสที่ 2: กฎหมายสิทธิคนพิการและการเข้าถึงบริการสาธารณะ",
      scene: "ร้านค้าแห่งหนึ่งปฏิเสธไม่ให้ผู้พิการทางการเห็นเข้าไปซื้อสินค้าโดยไม่มีเหตุผลอันสมควร กรณีนี้เกี่ยวข้องกับหลักกฎหมายใด?",
      opts: [
        { text: "เป็นการเลือกปฏิบัติโดยไม่เป็นธรรมต่อคนพิการ ขัดต่อ พ.ร.บ. ส่งเสริมและพัฒนาคุณภาพชีวิตคนพิการ", ok: true, msg: "ถูกต้องครับ! กฎหมายไทยคุ้มครองสิทธิคนพิการให้เข้าถึงสถานที่และบริการสาธารณะได้อย่างเท่าเทียมโดยไม่เลือกปฏิบัติ (+25 คะแนนพลเมือง)" },
        { text: "เป็นสิทธิ์ขาดของร้านค้าที่จะเลือกไม่ให้บริการใครก็ได้โดยไม่มีกฎหมายเกี่ยวข้อง", ok: false, msg: "ไม่ถูกต้องครับ การปฏิเสธเพราะความพิการถือเป็นการเลือกปฏิบัติโดยไม่เป็นธรรมซึ่งมีกฎหมายคุ้มครองไว้ชัดเจน (+5 คะแนน)" }
      ]
    },
    {
      title: "เคสที่ 3: สิทธิผู้บริโภคเมื่อซื้อสินค้าออนไลน์",
      scene: "คุณสั่งซื้อหูฟังออนไลน์แต่ได้รับสินค้าชำรุดและไม่ตรงตามที่โฆษณาไว้ ควรดำเนินการตามสิทธิผู้บริโภคอย่างไร?",
      opts: [
        { text: "เก็บหลักฐานใบเสร็จ ภาพ/ข้อความแชท แจ้งผู้ขายเพื่อขอเปลี่ยนหรือคืนเงิน และหากถูกปฏิเสธสามารถร้องเรียน สคบ. ได้", ok: true, msg: "ถูกต้องครับ! การเก็บหลักฐานและใช้ช่องทางคุ้มครองผู้บริโภคตามกฎหมายคือสิทธิขั้นพื้นฐานของพลเมือง (+25 คะแนนพลเมือง)" },
        { text: "โพสต์ด่าทอด้วยคำหยาบคายและเปิดเผยข้อมูลส่วนตัวผู้ขายโดยไม่ตรวจสอบหลักฐาน", ok: false, msg: "ระวังนะครับ การใช้คำหยาบหรือเปิดเผยข้อมูลส่วนบุคคลอาจทำให้เราเสี่ยงถูกฟ้องกลับได้ ควรใช้ช่องทางกฎหมายอย่างถูกต้อง (+5 คะแนน)" }
      ]
    }
  ];
  var civIdx = 0;

  function renderCivicsCase() {
    var c = CIVICS_CASES[civIdx % CIVICS_CASES.length];
    var titleEl = getEl("s5-civ-title");
    var sceneEl = getEl("s5-civ-scene");
    var optsEl = getEl("s5-civ-opts");
    var fbEl = getEl("s5-civ-fb");
    if (titleEl) titleEl.textContent = c.title;
    if (sceneEl) sceneEl.textContent = c.scene;
    if (fbEl) fbEl.textContent = "";
    if (!optsEl) return;
    optsEl.innerHTML = "";
    c.opts.forEach(function (o, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-block";
      b.textContent = (i + 1) + ". " + o.text;
      b.addEventListener("click", function () {
        playSfx(o.ok ? "win" : "choice");
        addSocialScore("civics", o.ok ? 25 : 5);
        if (fbEl) fbEl.textContent = o.msg;
        announceSR(o.msg);
      });
      optsEl.appendChild(b);
    });
  }

  // =========================================================================
  // STRAND 3: เศรษฐศาสตร์ (Dynamic Supply & Demand Market + Savings)
  // =========================================================================
  var MARKET_EVENTS = [
    { news: "ฤดูเก็บเกี่ยวอุดมสมบูรณ์ ข้าวสารออกสู่ตลาดจำนวนมาก (อุปทานสูง -> ราคาข้าวลดลง)", rice: 80, pepper: 150, silk: 240 },
    { news: "เกิดภัยแล้งในลุ่มน้ำเจ้าพระยา ข้าวสารหายาก (อุปทานลด -> ราคาข้าวพุ่งสูง)", rice: 180, pepper: 160, silk: 220 },
    { news: "เรือสำเภาต่างชาติเทียบท่าต้องการซื้อพริกไทยจำนวนมาก (อุปสงค์พุ่ง -> ราคาพริกไทยแพงขึ้น)", rice: 110, pepper: 260, silk: 250 },
    { news: "ใกล้เทศกาลงานบุญใหญ่ ผู้คนนิยมซื้อผ้าไหมทอมือ (อุปสงค์สูง -> ราคาผ้าไหมพุ่ง)", rice: 120, pepper: 140, silk: 340 }
  ];
  var econState = { cash: 1000, savings: 0, round: 0, inv: { rice: 0, pepper: 0, silk: 0 } };

  function renderEconMarket() {
    var ev = MARKET_EVENTS[econState.round % MARKET_EVENTS.length];
    var statusEl = getEl("s5-econ-status");
    var newsEl = getEl("s5-econ-news");
    var pricesEl = getEl("s5-econ-prices");
    if (statusEl) {
      statusEl.textContent = "เงินสด: " + econState.cash + " บาท | เงินออมสำรอง: " + econState.savings + " บาท | ในคลัง: ข้าว " + econState.inv.rice + ", พริกไทย " + econState.inv.pepper + ", ผ้าไหม " + econState.inv.silk;
    }
    if (newsEl) newsEl.textContent = "ข่าวตลาดรอบที่ " + (econState.round + 1) + ": " + ev.news;
    if (pricesEl) {
      pricesEl.textContent = "ราคาวันนี้ — ข้าวสาร: " + ev.rice + " บาท | พริกไทย: " + ev.pepper + " บาท | ผ้าไหม: " + ev.silk + " บาท";
    }
  }

  function tradeGood(item, isBuy) {
    var ev = MARKET_EVENTS[econState.round % MARKET_EVENTS.length];
    var price = ev[item];
    var label = item === "rice" ? "ข้าวสาร" : item === "pepper" ? "พริกไทย" : "ผ้าไหม";
    var fb = getEl("s5-econ-fb");
    if (isBuy) {
      if (econState.cash < price) {
        if (fb) fb.textContent = "เงินสดไม่พอซื้อ" + label + " (ต้องใช้ " + price + " บาท)";
        announceSR(fb ? fb.textContent : "เงินไม่พอ");
        return;
      }
      econState.cash -= price;
      econState.inv[item] += 1;
      playSfx("choice");
      if (fb) fb.textContent = "ซื้อ" + label + " 1 หน่วย ราคา " + price + " บาทแล้ว (เคล็ดลับเศรษฐศาสตร์: ซื้อตอนของล้นตลาดราคาถูก เพื่อขายตอนความต้องการสูง)";
    } else {
      if (econState.inv[item] <= 0) {
        if (fb) fb.textContent = "ไม่มี" + label + "ในคลังให้ขายครับ";
        announceSR(fb ? fb.textContent : "ไม่มีสินค้า");
        return;
      }
      econState.inv[item] -= 1;
      econState.cash += price;
      playSfx("win");
      addSocialScore("econ", 15);
      if (fb) fb.textContent = "ขาย" + label + " 1 หน่วย ได้เงิน " + price + " บาท (+15 คะแนนเศรษฐศาสตร์)";
    }
    renderEconMarket();
    announceSR(fb ? fb.textContent : "ทำรายการแล้ว");
  }

  function saveMoneyEcon() {
    var fb = getEl("s5-econ-fb");
    if (econState.cash < 100) {
      if (fb) fb.textContent = "ต้องมีเงินสดอย่างน้อย 100 บาทเพื่อแบ่งออมครับ";
      announceSR(fb ? fb.textContent : "เงินไม่พอออม");
      return;
    }
    econState.cash -= 100;
    econState.savings += 100;
    playSfx("win");
    addSocialScore("econ", 20);
    if (fb) fb.textContent = "แบ่งเงินออม 100 บาทสำเร็จ! ตรงตามหลักเศรษฐกิจพอเพียงด้านการมีภูมิคุ้มกัน (+20 คะแนนเศรษฐศาสตร์)";
    renderEconMarket();
    announceSR(fb ? fb.textContent : "ออมเงินสำเร็จ");
  }

  // =========================================================================
  // STRAND 4: ประวัติศาสตร์ (Historical Method: Primary vs Secondary Source)
  // =========================================================================
  var HIST_SOURCES = [
    { item: "ศิลาจารึกพ่อขุนรามคำแหง (หลักที่ 1) ที่จารึกขึ้นในสมัยสุโขทัย", isPrimary: true, exp: "เป็นหลักฐานชั้นต้น (Primary Source) เพราะสร้างขึ้นโดยบุคคลในเหตุการณ์หรือร่วมสมัยกับเหตุการณ์นั้นโดยตรง" },
    { item: "หนังสือเรียนประวัติศาสตร์ไทยที่นักวิชาการเรียบเรียงขึ้นใน พ.ศ. 2569", isPrimary: false, exp: "เป็นหลักฐานชั้นรอง (Secondary Source) เพราะเป็นการรวบรวมและตีความจากหลักฐานชั้นต้นในภายหลัง" },
    { item: "จดหมายเหตุลาลูแบร์ (บันทึกของราชทูตฝรั่งเศสที่เดินทางมาอยุธยาสมัยสมเด็จพระนารายณ์)", isPrimary: true, exp: "เป็นหลักฐานชั้นต้น (Primary Source) เพราะบันทึกจากสายตาผู้ที่อยู่ในเหตุการณ์จริงสมัยอยุธยา" },
    { item: "บทความวิเคราะห์สาเหตุการเสียกรุงศรีอยุธยาในนิตยสารยุคปัจจุบัน", isPrimary: false, exp: "เป็นหลักฐานชั้นรอง (Secondary Source) เพราะผู้เขียนไม่ได้อยู่ในเหตุการณ์จริง แต่อาศัยการค้นคว้าและวิเคราะห์ภายหลัง" },
    { item: "ประกาศพระราชบัญญัติเลิกทาส ร.ศ. 124 ในราชกิจจานุเบกษาสมัยรัชกาลที่ 5", isPrimary: true, exp: "เป็นหลักฐานชั้นต้น (Primary Source) ที่เป็นเอกสารทางราชการร่วมสมัย มีความน่าเชื่อถือสูงมาก" }
  ];
  var histIdx = 0;

  function renderHistDetective() {
    var s = HIST_SOURCES[histIdx % HIST_SOURCES.length];
    var qEl = getEl("s5-hist-item");
    var fbEl = getEl("s5-hist-fb");
    if (qEl) qEl.textContent = "หลักฐานที่ต้องตรวจสอบ (" + ((histIdx % HIST_SOURCES.length) + 1) + "/" + HIST_SOURCES.length + "): " + s.item;
    if (fbEl) fbEl.textContent = "";
  }

  function answerHistDetective(guessPrimary) {
    var s = HIST_SOURCES[histIdx % HIST_SOURCES.length];
    var ok = (guessPrimary === s.isPrimary);
    var fbEl = getEl("s5-hist-fb");
    playSfx(ok ? "win" : "choice");
    addSocialScore("history", ok ? 25 : 5);
    var msg = (ok ? "วิเคราะห์ถูกต้อง! " : "ยังไม่ตรงครับ ") + s.exp + (ok ? " (+25 คะแนนประวัติศาสตร์)" : " (+5 คะแนน)");
    if (fbEl) fbEl.textContent = msg;
    announceSR(msg);
  }

  // =========================================================================
  // STRAND 5: ภูมิศาสตร์ (Clock-Face Audio Compass — 6 Regions of Thailand)
  // =========================================================================
  var THAI_REGIONS = [
    {
      name: "ภาคเหนือ (ทิศ 12 นาฬิกา)",
      pan: 0, freq: 587.33,
      desc: "ภูมิประเทศเป็นทิวเขาสลับหุบเขา เป็นต้นกำเนิดแม่น้ำปิง วัง ยม น่าน อากาศหนาวเย็นในฤดูหนาว",
      q: "ในช่วงฤดูแล้งภาคเหนือมักเผชิญปัญหาฝุ่นควัน PM2.5 และไฟป่า แนวทางป้องกันที่ยั่งยืนที่สุดคือข้อใด?",
      opts: [
        { text: "งดเผาในที่โล่ง ทำแนวกันไฟชุมชน และนำเศษวัสดุเกษตรไปทำปุ๋ยหมัก", ok: true, msg: "ถูกต้องครับ! การลดการเผาและจัดการวัสดุเกษตรช่วยแก้ปัญหา PM2.5 ที่ต้นเหตุได้จริง (+25 คะแนนภูมิศาสตร์)" },
        { text: "จุดไฟเผาป่าล่วงหน้าโดยไม่มีการควบคุม", ok: false, msg: "อันตรายครับ การเผาโดยไม่ควบคุมยิ่งเพิ่มฝุ่นควันและทำลายป่าต้นน้ำ (+5 คะแนน)" }
      ]
    },
    {
      name: "ภาคตะวันออกเฉียงเหนือ / อีสาน (ทิศ 2 นาฬิกา)",
      pan: 0.55, freq: 523.25,
      desc: "ลักษณะเป็นที่ราบสูงโคราช มีแม่น้ำชีและแม่น้ำมูลไหลลงแม่น้ำโขง ดินส่วนใหญ่เป็นดินปนทรายไม่อุ้มน้ำ",
      q: "เนื่องจากดินปนทรายและฝนทิ้งช่วงบ่อย เกษตรกรควรจัดการน้ำตามแนวทางภูมิศาสตร์อย่างไร?",
      opts: [
        { text: "ขุดสระกักเก็บน้ำ ทำเกษตรผสมผสาน และปลูกพืชทนแล้งตามสภาพดิน", ok: true, msg: "ยอดเยี่ยม! การปรับการเกษตรให้สอดคล้องกับลักษณะดินและน้ำช่วยลดความเสี่ยงภัยแล้งได้มาก (+25 คะแนนภูมิศาสตร์)" },
        { text: "ปลูกเฉพาะพืชที่ใช้น้ำมากตลอดทั้งปีโดยไม่สำรองน้ำ", ok: false, msg: "เสี่ยงขาดทุนสูงครับ หากฝนทิ้งช่วงผลผลิตจะเสียหายทั้งหมด (+5 คะแนน)" }
      ]
    },
    {
      name: "ภาคกลาง (จุดศูนย์กลาง)",
      pan: 0, freq: 440.0,
      desc: "เป็นที่ราบลุ่มแม่น้ำเจ้าพระยา ดินตะกอนอุดมสมบูรณ์ เหมาะแก่การทำนา เป็นอู่ข้าวอู่น้ำของประเทศ",
      q: "เมื่อเข้าสู่ฤดูน้ำหลากในพื้นที่ราบลุ่มภาคกลาง การเตรียมรับมือน้ำท่วมข้อใดปลอดภัยที่สุด?",
      opts: [
        { text: "ติดตามประกาศระดับน้ำ เก็บของขึ้นที่สูง ตัดปลั๊กไฟชั้นล่าง และเตรียมถุงยังชีพ", ok: true, msg: "ถูกต้องและปลอดภัยที่สุดครับ! การตัดไฟและเตรียมพร้อมล่วงหน้าช่วยลดอันตรายจากน้ำท่วมฉับพลัน (+25 คะแนนภูมิศาสตร์)" },
        { text: "เดินลุยน้ำท่วมสูงใกล้เสาไฟฟ้าโดยไม่สวมรองเท้า", ok: false, msg: "อันตรายมากครับ เสี่ยงทั้งไฟดูดและโรคฉี่หนู ควรหลีกเลี่ยงเสมอ (+5 คะแนน)" }
      ]
    },
    {
      name: "ภาคตะวันออก (ทิศ 3 นาฬิกา)",
      pan: 0.85, freq: 659.25,
      desc: "มีชายฝั่งทะเลอ่าวไทย ท่าเรือน้ำลึก อุตสาหกรรม และสวนผลไม้เมืองร้อน เช่น ทุเรียน มังคุด เงาะ",
      q: "การพัฒนาพื้นที่อุตสาหกรรมควบคู่กับการเกษตรและชายฝั่งในภาคตะวันออกควรคำนึงถึงเรื่องใดมากที่สุด?",
      opts: [
        { text: "บำบัดน้ำเสียก่อนปล่อยและจัดสรรแหล่งน้ำให้สมดุลระหว่างชุมชน เกษตร และโรงงาน", ok: true, msg: "ถูกต้องครับ! การจัดการสิ่งแวดล้อมและทรัพยากรน้ำอย่างสมดุลคือหัวใจของการพัฒนาที่ยั่งยืน (+25 คะแนนภูมิศาสตร์)" },
        { text: "ปล่อยน้ำเสียลงทะเลโดยตรงเพื่อประหยัดต้นทุน", ok: false, msg: "ไม่ได้เด็ดขาดครับ จะทำลายระบบนิเวศทางทะเลและอาชีพประมงพื้นบ้าน (+5 คะแนน)" }
      ]
    },
    {
      name: "ภาคตะวันตก (ทิศ 9 นาฬิกา)",
      pan: -0.85, freq: 392.0,
      desc: "มีทิวเขาถนนธงชัยและตะนาวศรี ป่าไม้สมบูรณ์ เป็นที่ตั้งเขื่อนผลิตไฟฟ้าสำคัญและแหล่งอัญมณี",
      q: "พื้นที่ใกล้รอยเลื่อนมีพลังในภาคตะวันตก หากเกิดแผ่นดินไหวขณะอยู่ในอาคาร ควรทำอย่างไร?",
      opts: [
        { text: "หมอบลงใต้โต๊ะแข็งแรง ป้องกันศีรษะ อยู่ห่างกระจก และรอจนแรงสั่นหยุดจึงอพยพออกนอกอาคาร", ok: true, msg: "ถูกต้องตามหลักสากล (หมอบ-ป้อง-เกาะ) ช่วยลดการบาดเจ็บจากสิ่งของตกหล่นได้มากที่สุด (+25 คะแนนภูมิศาสตร์)" },
        { text: "รีบวิ่งขึ้นลงลิฟต์ทันทีขณะตึกกำลังสั่นไหว", ok: false, msg: "ห้ามใช้ลิฟต์ขณะเกิดแผ่นดินไหวเด็ดขาดครับ เพราะไฟอาจดับและติดค้างในลิฟต์ได้ (+5 คะแนน)" }
      ]
    },
    {
      name: "ภาคใต้ (ทิศ 6 นาฬิกา)",
      pan: 0, freq: 349.23,
      desc: "ลักษณะเป็นคาบสมุทรขนาบด้วยอ่าวไทยและทะเลอันดามัน มีฝนตกชุกเกือบตลอดปี เด่นด้านยางพารา ปาล์มน้ำมัน และประมง",
      q: "เมื่อกรมอุตุนิยมวิทยาเตือนมรสุมและคลื่นลมแรงในภาคใต้ ชาวประมงและนักท่องเที่ยวควรปฏิบัติอย่างไร?",
      opts: [
        { text: "งดนำเรือเล็กออกจากฝั่ง ติดตามพยากรณ์อากาศ และหลีกเลี่ยงการลงเล่นน้ำทะเล", ok: true, msg: "ถูกต้องครับ! การเชื่อฟังคำเตือนภัยธรรมชาติช่วยรักษาชีวิตได้แน่นอน (+25 คะแนนภูมิศาสตร์)" },
        { text: "ออกเรือตามปกติเพราะคิดว่าคลื่นคงไม่แรง", ok: false, msg: "เสี่ยงอันตรายต่อชีวิตมากครับ มรสุมภาคใต้สามารถเกิดคลื่นสูงฉับพลันได้ (+5 คะแนน)" }
      ]
    }
  ];
  var geoIdx = 0;

  function renderGeoRegion() {
    var r = THAI_REGIONS[geoIdx % THAI_REGIONS.length];
    playPan(r.pan, r.freq, 0.3);
    var nameEl = getEl("s5-geo-name");
    var descEl = getEl("s5-geo-desc");
    var qEl = getEl("s5-geo-q");
    var optsEl = getEl("s5-geo-opts");
    var fbEl = getEl("s5-geo-fb");
    if (nameEl) nameEl.textContent = r.name;
    if (descEl) descEl.textContent = r.desc;
    if (qEl) qEl.textContent = "ภารกิจเอาตัวรอดและสิ่งแวดล้อม: " + r.q;
    if (fbEl) fbEl.textContent = "";
    if (!optsEl) return;
    optsEl.innerHTML = "";
    r.opts.forEach(function (o, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-block";
      b.textContent = (i + 1) + ". " + o.text;
      b.addEventListener("click", function () {
        playSfx(o.ok ? "win" : "choice");
        addSocialScore("geo", o.ok ? 25 : 5);
        if (fbEl) fbEl.textContent = o.msg;
        announceSR(o.msg);
      });
      optsEl.appendChild(b);
    });
  }

  // =========================================================================
  // TAB ROUTING & INITIALIZATION
  // =========================================================================
  function switchSocialTab(panelId) {
    var tabMap = {
      "s5-panel-religion": "btn-s5-tab-religion",
      "s5-panel-civics": "btn-s5-tab-civics",
      "s5-panel-econ": "btn-s5-tab-econ",
      "s5-panel-history": "btn-s5-tab-history",
      "s5-panel-geo": "btn-s5-tab-geo"
    };
    Object.keys(tabMap).forEach(function (pid) {
      var active = pid === panelId;
      var el = getEl(pid);
      if (el) el.classList.toggle("hidden", !active);
      var tb = getEl(tabMap[pid]);
      if (tb) {
        tb.setAttribute("aria-selected", active ? "true" : "false");
        tb.classList.toggle("btn-primary", active);
      }
    });
    if (panelId === "s5-panel-religion") renderReligionCase();
    if (panelId === "s5-panel-civics") renderCivicsCase();
    if (panelId === "s5-panel-econ") renderEconMarket();
    if (panelId === "s5-panel-history") renderHistDetective();
    if (panelId === "s5-panel-geo") renderGeoRegion();
  }

  function bindClick(id, fn) {
    var el = getEl(id);
    if (el) el.addEventListener("click", fn);
  }

  function initSocial5() {
    bindClick("btn-open-social5", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var sc = getEl("screen-social5");
      if (sc) sc.classList.remove("hidden");
      var h = getEl("social5-heading");
      if (h) h.focus();
      renderMasterySummary();
      switchSocialTab("s5-panel-religion");
      announceSR("เข้าสู่โหมดบูรณาการสังคมศึกษาครบ 5 สาระแล้วครับ");
    });

    bindClick("btn-close-social5", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var st = getEl("screen-start");
      if (st) st.classList.remove("hidden");
      var h = getEl("start-heading");
      if (h) h.focus();
      announceSR("กลับสู่หน้าแรกแล้วครับ");
    });

    bindClick("btn-s5-tab-religion", function () { switchSocialTab("s5-panel-religion"); announceSR("สาระที่ 1 ศาสนา ศีลธรรม จริยธรรม"); });
    bindClick("btn-s5-tab-civics", function () { switchSocialTab("s5-panel-civics"); announceSR("สาระที่ 2 หน้าที่พลเมือง กฎหมาย และต้านโกง"); });
    bindClick("btn-s5-tab-econ", function () { switchSocialTab("s5-panel-econ"); announceSR("สาระที่ 3 เศรษฐศาสตร์และตลาดจำลอง"); });
    bindClick("btn-s5-tab-history", function () { switchSocialTab("s5-panel-history"); announceSR("สาระที่ 4 ประวัติศาสตร์และนักสืบหลักฐาน"); });
    bindClick("btn-s5-tab-geo", function () { switchSocialTab("s5-panel-geo"); announceSR("สาระที่ 5 ภูมิศาสตร์เข็มทิศเสียง 6 ภูมิภาค"); });

    bindClick("btn-s5-rel-next", function () { relIdx++; renderReligionCase(); announceSR("เปลี่ยนเป็นสถานการณ์ศาสนาข้อถัดไป"); });
    bindClick("btn-s5-civ-next", function () { civIdx++; renderCivicsCase(); announceSR("เปลี่ยนเป็นกรณีศึกษาหน้าที่พลเมืองข้อถัดไป"); });

    bindClick("btn-econ-buy-rice", function () { tradeGood("rice", true); });
    bindClick("btn-econ-sell-rice", function () { tradeGood("rice", false); });
    bindClick("btn-econ-buy-pepper", function () { tradeGood("pepper", true); });
    bindClick("btn-econ-sell-pepper", function () { tradeGood("pepper", false); });
    bindClick("btn-econ-buy-silk", function () { tradeGood("silk", true); });
    bindClick("btn-econ-sell-silk", function () { tradeGood("silk", false); });
    bindClick("btn-econ-save", saveMoneyEcon);
    bindClick("btn-econ-next-round", function () {
      econState.round++;
      playSfx("dice");
      renderEconMarket();
      announceSR("เข้าสู่รอบตลาดใหม่แล้ว ราคาสินค้าเปลี่ยนแปลงตามข่าวเศรษฐกิจ");
    });

    bindClick("btn-hist-primary", function () { answerHistDetective(true); });
    bindClick("btn-hist-secondary", function () { answerHistDetective(false); });
    bindClick("btn-hist-next", function () { histIdx++; renderHistDetective(); announceSR("เปลี่ยนเป็นหลักฐานทางประวัติศาสตร์ชิ้นถัดไป"); });

    bindClick("btn-geo-next", function () { geoIdx++; renderGeoRegion(); announceSR("เดินทางไปยังภูมิภาคถัดไปแล้วครับ"); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSocial5);
  } else {
    initSocial5();
  }

  window.ThaiHistorySocial5 = { version: "15.0.13" };
})();