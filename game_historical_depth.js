/**
 * THAI HISTORY - LIFE THROUGH TIME
 * Historical Depth Expansion (v19.1.0) — Shortcut: Alt+M
 * 100% Original Code — Zero copied code from external repositories.
 *
 * Includes:
 * 1. Era-Accurate Thai Currency Formatter (พดด้วง บาท/สลึง/เฟื้อง/เบี้ย -> บาท/สตางค์)
 * 2. Historical Thai Departments/Factions & NPC Affinity across all 8 eras
 * 3. Player-to-Player Grand Market (uses existing Firebase online_market rules!) + Anti-Duplication Ledger
 * 4. Historically Accurate Disasters across all 8 eras (Sukhothai to Present)
 * 5. Personal Living Chronicle & Dynasty Legacy (สืบทอดมรดกตระกูลข้ามรุ่น)
 * 6. Blind-First Thai Audio Rhythm & Craft Minigame (ตีดาบ/ปั้นสังคโลก/พายเรือตามจังหวะเสียงกลอง)
 */
(function () {
  "use strict";

  var VERSION = "19.1.0";
  var STORAGE_KEY = "th_historical_depth_v15_7";

  // ===== 1. ERA-ACCURATE THAI CURRENCY SYSTEM =====
  var ERA_CURRENCY_META = {
    sukhothai: { system: "podduang", mainUnit: "บาทพดด้วง", subUnit: "เบี้ยหอย", eraName: "สุโขทัย" },
    ayutthaya_early: { system: "podduang", mainUnit: "บาทพดด้วง", subUnit: "เฟื้อง/เบี้ย", eraName: "อยุธยาตอนต้น" },
    ayutthaya_mid: { system: "podduang", mainUnit: "บาทพดด้วง", subUnit: "สลึง/เฟื้อง", eraName: "อยุธยาตอนกลาง" },
    ayutthaya_late: { system: "podduang", mainUnit: "บาทพดด้วง", subUnit: "สลึง/เบี้ย", eraName: "อยุธยาตอนปลาย" },
    thonburi: { system: "podduang", mainUnit: "บาทพดด้วง", subUnit: "สลึง/เฟื้อง", eraName: "ธนบุรี" },
    rattanakosin_early: { system: "podduang", mainUnit: "บาทพดด้วง", subUnit: "สลึง/อัฐ", eraName: "รัตนโกสินทร์ตอนต้น" },
    rattanakosin_reform: { system: "decimal", mainUnit: "บาท (เหรียญกษาปณ์)", subUnit: "สตางค์", eraName: "รัตนโกสินทร์ยุคปฏิรูป" },
    present: { system: "decimal", mainUnit: "บาท", subUnit: "สตางค์", eraName: "ยุคปัจจุบัน" }
  };

  function getActiveEraId() {
    try {
      if (window.THLivingWorld && typeof window.THLivingWorld.getState === "function") {
        var lw = window.THLivingWorld.getState();
        if (lw && lw.eraId) return lw.eraId;
      }
    } catch (e) {}
    return "ayutthaya_mid";
  }

  function formatEraCurrency(amount, eraId) {
    var val = Math.max(0, Math.round(Number(amount) || 0));
    var eid = eraId || getActiveEraId();
    var meta = ERA_CURRENCY_META[eid] || ERA_CURRENCY_META.ayutthaya_mid;
    if (meta.system === "podduang") {
      // 1 บาทพดด้วง = 4 สลึง = 8 เฟื้อง (เกมใช้ 10 หน่วยกลาง = 1 บาทพดด้วง เพื่ออ่านง่ายและสมจริง)
      var baht = Math.floor(val / 10);
      var rem = val % 10;
      var salung = Math.floor((rem * 4) / 10);
      var bia = (rem * 640) % 1600;
      if (baht > 0 && salung > 0) return baht + " " + meta.mainUnit + " " + salung + " สลึง";
      if (baht > 0) return baht + " " + meta.mainUnit;
      if (salung > 0) return salung + " สลึง (" + (val * 64) + " เบี้ย)";
      return (val * 64) + " เบี้ยหอย";
    }
    return val + " " + meta.mainUnit;
  }

  // ===== 2. HISTORICAL THAI DEPARTMENTS & NPCs (ALL 8 ERAS) =====
  var HISTORICAL_FACTIONS = [
    {
      id: "sukhothai_sangkhalok", eraId: "sukhothai",
      name: "กรมช่างเตาทุเรียงและเครื่องสังคโลก",
      npcName: "ครูช่างปั้นเมืองศรีสัชนาลัย",
      desc: "แหล่งผลิตชามสังคโลกส่งออกทั่วภูมิภาค ฝึกฝีมือปั้นและคุมอุณหภูมิเตาเผา",
      missionTitle: "ส่งเครื่องสังคโลกและฟืนแห้งเข้าเตาทุเรียง",
      rewardMerit: 35, rewardCoins: 45
    },
    {
      id: "sukhothai_pasan", eraId: "sukhothai",
      name: "สมาคมพ่อค้าตลาดปสานสุโขทัย",
      npcName: "นายตลาดปสาน",
      desc: "ตลาดการค้าเสรีตามหลักศิลาจารึก ใครใคร่ค้าช้างค้า ใครใคร่ค้าม้าค้า",
      missionTitle: "ขนส่งผ้าทอและเกลือสินเธาว์มาแลกเปลี่ยนที่ตลาดปสาน",
      rewardMerit: 30, rewardCoins: 55
    },
    {
      id: "ayutthaya_jatusadom", eraId: "ayutthaya_early",
      name: "กรมจตุสดมภ์ (เวียง วัง คลัง นา)",
      npcName: "ขุนเวียงผู้ดูแลความสงบพระนคร",
      desc: "เสาหลักการปกครอง 4 กรมในสมัยสมเด็จพระบรมไตรโลกนาถ ดูแลราษฎร เสบียง และพระคลัง",
      missionTitle: "ตรวจตราความเรียบร้อยชุมชนและรวบรวมข้าวเปลือกเข้าฉางหลวง",
      rewardMerit: 45, rewardCoins: 50
    },
    {
      id: "ayutthaya_phraklang", eraId: "ayutthaya_mid",
      name: "กรมพระคลังสินค้าและสำเภาหลวง",
      npcName: "ออกญาพระคลังสินค้า",
      desc: "ศูนย์กลางการค้าสำเภานานาชาติของกรุงศรีอยุธยา ค้าขายพริกไทย ไม้ฝาง และหนังสัตว์",
      missionTitle: "จัดเตรียมสินค้าต้องห้ามและของป่าลงเรือสำเภาหลวง",
      rewardMerit: 50, rewardCoins: 75
    },
    {
      id: "ayutthaya_phutthaisawan", eraId: "ayutthaya_late",
      name: "สำนักดาบพุทไธสวรรย์และกองอาสา",
      npcName: "ครูดาบวัดพุทไธสวรรย์",
      desc: "สำนักฝึกอาวุธและยุทธวิธีป้องกันพระนครในยามศึกสงคราม",
      missionTitle: "ฝึกเพลงดาบและช่วยจัดหาเสบียงให้ค่ายป้องกันพระนคร",
      rewardMerit: 55, rewardCoins: 60
    },
    {
      id: "thonburi_navy", eraId: "thonburi",
      name: "กองทัพเรือพระราชวังเดิมและกรมเสบียง",
      npcName: "หลวงยกกระบัตรกองเรือธนบุรี",
      desc: "ฟื้นฟูบ้านเมืองหลังเสียกรุง ปราบชุมนุม และบรรเทาภาวะข้าวยากหมากแพง",
      missionTitle: "ลำเลียงข้าวสารและเวชภัณฑ์ทางน้ำให้ราษฎรริมฝั่งธนบุรี",
      rewardMerit: 55, rewardCoins: 65
    },
    {
      id: "rattana_kromtha", eraId: "rattanakosin_early",
      name: "กรมท่าซ้าย-กรมท่าขวา และกรมช่างสิบหมู่",
      npcName: "พระยาโชฎึกราชเศรษฐี",
      desc: "ดูแลเรือสำเภาค้าขายและงานประณีตศิลป์สร้างวัดพระแก้วและพระนคร",
      missionTitle: "ส่งมอบไม้สักทองและงานฝีมือประดับพระอารามหลวง",
      rewardMerit: 50, rewardCoins: 80
    },
    {
      id: "rattana_reform", eraId: "rattanakosin_reform",
      name: "กรมศึกษาธิการและเครือข่ายปฏิรูปรัชกาลที่ 5",
      npcName: "ขุนวิจิตรอักษร",
      desc: "ขับเคลื่อนการเลิกทาส สร้างโรงเรียน การรถไฟ และการสาธารณสุขสมัยใหม่",
      missionTitle: "ช่วยจัดทำแบบเรียนและสำรวจเส้นทางคมนาคมใหม่",
      rewardMerit: 60, rewardCoins: 85
    },
    {
      id: "present_heritage", eraId: "present",
      name: "เครือข่ายอนุรักษ์มรดกและนวัตกรรมเพื่อทุกคน",
      npcName: "อาจารย์ประจำพิพิธภัณฑ์ประวัติศาสตร์",
      desc: "เชื่อมองค์ความรู้ประวัติศาสตร์ไทยเข้ากับเทคโนโลยีเพื่อการเข้าถึงของทุกคน",
      missionTitle: "บันทึกเรื่องราวประวัติศาสตร์ท้องถิ่นและสร้างสื่อการเรียนรู้ที่เข้าถึงได้",
      rewardMerit: 65, rewardCoins: 90
    }
  ];

  var RANKS_HISTORICAL = [
    { level: 1, title: "ไพร่สม", minRep: 0 },
    { level: 2, title: "หัวหมื่น", minRep: 60 },
    { level: 3, title: "ขุน", minRep: 150 },
    { level: 4, title: "หลวง", minRep: 280 },
    { level: 5, title: "พระ", minRep: 450 },
    { level: 6, title: "พระยา", minRep: 700 }
  ];

  var RANKS_MODERN = [
    { level: 1, title: "อาสาสมัครชุมชน", minRep: 0 },
    { level: 2, title: "นักสำรวจท้องถิ่น", minRep: 60 },
    { level: 3, title: "ผู้ช่วยภัณฑารักษ์", minRep: 150 },
    { level: 4, title: "นักประวัติศาสตร์อาวุโส", minRep: 280 },
    { level: 5, title: "ผู้อำนวยการโครงการมรดก", minRep: 450 },
    { level: 6, title: "ปราชญ์ประวัติศาสตร์แห่งชาติ", minRep: 700 }
  ];

  function getRankForRep(rep, eraId) {
    var list = (eraId === "present") ? RANKS_MODERN : RANKS_HISTORICAL;
    var cur = list[0];
    for (var i = 0; i < list.length; i++) {
      if (rep >= list[i].minRep) cur = list[i];
    }
    return cur;
  }

  function getAffinityLabel(points) {
    if (points >= 200) return "ศิษย์เอกและผู้ไว้วางใจ";
    if (points >= 120) return "คนสนิท";
    if (points >= 60) return "มิตรสหาย";
    if (points >= 20) return "คนคุ้นเคย";
    return "คนแปลกหน้า";
  }

  // ===== 3. HISTORICALLY ACCURATE DISASTERS (SUKHOTHAI TO PRESENT) =====
  var HISTORICAL_DISASTERS = [
    {
      id: "sukhothai_drought", eraId: "sukhothai",
      name: "ภัยแล้งลุ่มน้ำยม (ต้องเร่งขุดลอกทำนบสรีดภงส์)",
      weatherCue: "wind", sfxCue: "wind",
      mitigationAction: "ช่วยชาวเมืองขุดลอกคลองส่งน้ำจากทำนบพระร่วง (สรีดภงส์)",
      shelterDesc: "หลบแดดร้อนในเรือนไทยและแบ่งปันน้ำต้มสะอาด",
      rewardMerit: 45, rewardCoins: 40, yearLabel: "ราว พ.ศ. 1840"
    },
    {
      id: "ayutthaya_flood", eraId: "ayutthaya_early",
      name: "หน้าน้ำหลากทุ่งเจ้าพระยา",
      weatherCue: "rain", sfxCue: "thunder",
      mitigationAction: "พายเรือช่วยขนข้าวเปลือกและสัตว์เลี้ยงขึ้นที่สูง",
      shelterDesc: "ขึ้นไปหลบบนเรือนไทยยกใต้ถุนสูงอย่างปลอดภัย",
      rewardMerit: 50, rewardCoins: 45, yearLabel: "สมัยอยุธยาตอนต้น"
    },
    {
      id: "ayutthaya_fire", eraId: "ayutthaya_mid",
      name: "อัคคีภัยย่านตลาดใหญ่พระนคร",
      weatherCue: "wind", sfxCue: "bell_temple",
      mitigationAction: "ช่วยตักน้ำจากคลองดับไฟและกันแนวเพลิงไม่ให้ลามถึงวัด",
      shelterDesc: "อพยพออกจากย่านตลาดกลับเข้าเรือนริมคลอง",
      rewardMerit: 55, rewardCoins: 55, yearLabel: "สมัยอยุธยาตอนกลาง"
    },
    {
      id: "ayutthaya_siege_supply", eraId: "ayutthaya_late",
      name: "ภาวะฉุกเฉินเสบียงขาดแคลนยามศึกประชิดพระนคร",
      weatherCue: "wind", sfxCue: "drum_hit",
      mitigationAction: "ร่วมลำเลียงข้าวสารและเกลือส่งเข้าโรงทานพระนคร",
      shelterDesc: "ปิดประตูเรือนและปันส่วนเสบียงอย่างประหยัด",
      rewardMerit: 65, rewardCoins: 50, yearLabel: "พ.ศ. 2308-2310"
    },
    {
      id: "thonburi_famine", eraId: "thonburi",
      name: "ภาวะข้าวยากหมากแพงหลังเสียกรุง (ข้าวสารแพงถึงถังละ 5 บาท)",
      weatherCue: "wind", sfxCue: "bell_temple",
      mitigationAction: "ช่วยกรมเสบียงแจกจ่ายข้าวสารและเพาะปลูกข้าวนาปรังฟื้นเมือง",
      shelterDesc: "ประคองครอบครัวในเรือนและประหยัดอาหาร",
      rewardMerit: 65, rewardCoins: 60, yearLabel: "พ.ศ. 2311"
    },
    {
      id: "rattana_cholera_2363", eraId: "rattanakosin_early",
      name: "โรคป่วงใหญ่ (อหิวาตกโรคระบาดหนัก พ.ศ. 2363)",
      weatherCue: "rain", sfxCue: "bell_temple",
      mitigationAction: "ช่วยต้มน้ำสะอาด แจกสมุนไพร และดูแลผู้ป่วยตามหลักสาธารณสุข",
      shelterDesc: "กักตัวอยู่ในเรือนไทยและดื่มเฉพาะน้ำต้มสุก",
      rewardMerit: 70, rewardCoins: 55, yearLabel: "พ.ศ. 2363"
    },
    {
      id: "rattana_flood_2374", eraId: "rattanakosin_early",
      name: "น้ำท่วมใหญ่พระนคร พ.ศ. 2374",
      weatherCue: "rain", sfxCue: "thunder",
      mitigationAction: "ช่วยเสริมคันดินและลำเลียงเสบียงทางเรือให้ชาวบ้าน",
      shelterDesc: "พักอาศัยบนชั้นบนของเรือนไม้สักยกพื้น",
      rewardMerit: 60, rewardCoins: 55, yearLabel: "พ.ศ. 2374"
    },
    {
      id: "rattana_reform_storm", eraId: "rattanakosin_reform",
      name: "พายุลมสลาตันอ่าวไทยและไฟไหม้ชุมชนค้าขาย",
      weatherCue: "rain", sfxCue: "thunder",
      mitigationAction: "ช่วยผูกเรือสำเภาและอพยพสินค้าออกจากโกดังริมน้ำ",
      shelterDesc: "หลบพายุในอาคารแข็งแรงจนคลื่นลมสงบ",
      rewardMerit: 60, rewardCoins: 65, yearLabel: "ราว พ.ศ. 2435"
    },
    {
      id: "present_flood_2554", eraId: "present",
      name: "มหาอุทกภัย พ.ศ. 2554",
      weatherCue: "rain", sfxCue: "thunder",
      mitigationAction: "ร่วมกรอกกระสอบทรายและช่วยอพยพผู้สูงอายุกับคนพิการไปยังศูนย์พักพิง",
      shelterDesc: "เตรียมถุงยังชีพและย้ายทรัพย์สินขึ้นชั้นสองของบ้าน",
      rewardMerit: 75, rewardCoins: 70, yearLabel: "พ.ศ. 2554"
    },
    {
      id: "present_pm25", eraId: "present",
      name: "วิกฤตฝุ่น PM 2.5 เกินค่ามาตรฐาน",
      weatherCue: "wind", sfxCue: "wind",
      mitigationAction: "ร่วมรณรงค์ลดการเผาและแจกหน้ากากป้องกันฝุ่นให้คนในชุมชน",
      shelterDesc: "ปิดหน้าต่างพักในอาคารและเปิดเครื่องฟอกอากาศ",
      rewardMerit: 50, rewardCoins: 55, yearLabel: "ยุคปัจจุบัน"
    }
  ];

  // ===== STATE & PERSISTENCE =====
  function createDefaultState() {
    return {
      version: VERSION,
      joinedFactionId: null,
      reputation: 0,
      npcAffinity: {}, // factionId -> points
      missionsCompleted: 0,
      activeDisaster: null, // { id, startedAt, resolved }
      disastersSurvived: 0,
      chronicle: [
        {
          id: "init_1",
          ts: Date.now(),
          eraId: "sukhothai",
          title: "เริ่มต้นบันทึกพงศาวดารชีวิต",
          detail: "ก้าวแรกสู่เส้นทางชีวิตผ่านกาลเวลาในแผ่นดินไทย"
        }
      ],
      dynastyGeneration: 1,
      dynastyHeirlooms: [],
      dynastyBonusPct: 0,
      localMarketListings: [
        {
          id: "seed_mkt_1",
          sellerAlias: "พ่อค้าเร่สุโขทัย",
          sellerUid: "npc_sukhothai",
          itemId: "silk_bolt",
          itemName: "ผ้าไหมทอมือสุโขทัย",
          price: 40,
          eraId: "sukhothai",
          status: "open",
          ts: Date.now() - 3600000
        },
        {
          id: "seed_mkt_2",
          sellerAlias: "ช่างเหล็กน้ำพี้",
          sellerUid: "npc_ayutthaya",
          itemId: "iron_blade_craft",
          itemName: "ดาบเหล็กน้ำพี้ตีมือ",
          price: 120,
          eraId: "ayutthaya_mid",
          status: "open",
          ts: Date.now() - 1800000
        }
      ],
      ledger: [], // Anti-duplication transaction ledger [{ txId, type, itemId, price, ts }]
      rhythmWins: 0,
      rhythmBestScore: 0
    };
  }

  var state = createDefaultState();

  function loadState() {
    try {
      if (typeof localStorage !== "undefined") {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            state = Object.assign(createDefaultState(), parsed);
            state.version = VERSION;
          }
        }
      }
    } catch (e) {}
  }

  function saveState() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch (e) {}
  }

  loadState();

  function announce(msg) {
    if (!msg) return;
    try {
      var live = document.getElementById("th-depth-live");
      if (live) {
        live.textContent = "";
        setTimeout(function () { live.textContent = msg; }, 25);
      }
      if (typeof window.speak === "function") {
        window.speak(msg);
      }
    } catch (e) {}
  }

  function playReal(id, pan, vol) {
    try {
      if (window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        window.THRealAudio.playRealSfx(id, pan || 0, vol || 0.85);
      }
    } catch (e) {}
  }

  function addChronicleEntry(title, detail) {
    var entry = {
      id: "chr_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      ts: Date.now(),
      eraId: getActiveEraId(),
      title: String(title || "เหตุการณ์สำคัญ"),
      detail: String(detail || "")
    };
    state.chronicle.unshift(entry);
    if (state.chronicle.length > 60) state.chronicle = state.chronicle.slice(0, 60);
    saveState();
    return entry;
  }

  function getCoins() {
    try {
      if (window.THLivingWorld && typeof window.THLivingWorld.getState === "function") {
        var lw = window.THLivingWorld.getState();
        if (lw && typeof lw.coins === "number") return lw.coins;
      }
    } catch (e) {}
    return 100;
  }

  function adjustCoins(delta) {
    try {
      if (window.THLivingWorld && typeof window.THLivingWorld.getState === "function") {
        var lw = window.THLivingWorld.getState();
        if (lw && typeof lw.coins === "number") {
          lw.coins = Math.max(0, lw.coins + Math.round(delta));
          if (typeof localStorage !== "undefined") {
            localStorage.setItem("th_living_world_v15_3", JSON.stringify(lw));
          }
          return lw.coins;
        }
      }
    } catch (e) {}
    return Math.max(0, 100 + Math.round(delta));
  }

  // ===== FACTION ACTIONS =====
  function getFactionById(fid) {
    for (var i = 0; i < HISTORICAL_FACTIONS.length; i++) {
      if (HISTORICAL_FACTIONS[i].id === fid) return HISTORICAL_FACTIONS[i];
    }
    return null;
  }

  function joinFaction(fid) {
    var f = getFactionById(fid);
    if (!f) return { ok: false, message: "ไม่พบสังกัดกรมกองที่เลือก" };
    state.joinedFactionId = f.id;
    if (!state.npcAffinity[f.id]) state.npcAffinity[f.id] = 10;
    addChronicleEntry("เข้าสังกัด " + f.name, "ฝากตัวกับ " + f.npcName + " เริ่มต้นรับราชการและภารกิจ");
    saveState();
    playReal("bell_temple", 0, 0.8);
    var msg = "เข้าสังกัด " + f.name + " เรียบร้อยแล้ว ผู้ดูแลคือ " + f.npcName + " ยศปัจจุบัน " + getRankForRep(state.reputation, f.eraId).title;
    announce(msg);
    return { ok: true, faction: f, message: msg };
  }

  function completeFactionMission() {
    var f = getFactionById(state.joinedFactionId);
    if (!f) return { ok: false, message: "กรุณาเลือกเข้าสังกัดกรมกองก่อนทำภารกิจ" };
    var oldRank = getRankForRep(state.reputation, f.eraId);
    var bonusMult = 1 + (state.dynastyBonusPct / 100);
    var gainedCoins = Math.round(f.rewardCoins * bonusMult);
    state.reputation += f.rewardMerit;
    state.npcAffinity[f.id] = (state.npcAffinity[f.id] || 0) + 25;
    state.missionsCompleted += 1;
    adjustCoins(gainedCoins);
    var newRank = getRankForRep(state.reputation, f.eraId);
    var rankUpText = "";
    if (newRank.level > oldRank.level) {
      rankUpText = " เลื่อนยศเป็น " + newRank.title + " แล้ว!";
      addChronicleEntry("เลื่อนยศเป็น " + newRank.title, "ได้รับความดีความชอบใน " + f.name);
      playReal("bell_temple", 0, 0.9);
    } else {
      playReal("coins", 0.15, 0.8);
    }
    saveState();
    var msg = "ทำภารกิจ " + f.missionTitle + " สำเร็จ ได้รับ " + formatEraCurrency(gainedCoins, f.eraId) +
      " และชื่อเสียง +" + f.rewardMerit + " ความสนิทกับ " + f.npcName + " ระดับ " + getAffinityLabel(state.npcAffinity[f.id]) + "." + rankUpText;
    announce(msg);
    return { ok: true, gainedCoins: gainedCoins, newRank: newRank, message: msg };
  }

  // ===== DISASTER ACTIONS =====
  function triggerHistoricalDisaster(eraIdOverride) {
    var eid = eraIdOverride || getActiveEraId();
    var candidates = HISTORICAL_DISASTERS.filter(function (d) { return d.eraId === eid; });
    if (!candidates.length) candidates = HISTORICAL_DISASTERS;
    var picked = candidates[Math.floor(Math.random() * candidates.length)];
    state.activeDisaster = {
      id: picked.id,
      name: picked.name,
      eraId: picked.eraId,
      yearLabel: picked.yearLabel,
      mitigationAction: picked.mitigationAction,
      shelterDesc: picked.shelterDesc,
      rewardMerit: picked.rewardMerit,
      rewardCoins: picked.rewardCoins,
      startedAt: Date.now(),
      resolved: false
    };
    saveState();
    playReal(picked.sfxCue || "thunder", 0, 0.95);
    if (window.THRealAudio && typeof window.THRealAudio.updateEnvironmentAmbience === "function") {
      window.THRealAudio.updateEnvironmentAmbience({ weather: picked.weatherCue === "rain" ? "rain" : "cold_wind" });
    }
    var msg = "ประกาศเตือนภัยประวัติศาสตร์ (" + picked.yearLabel + "): เกิด " + picked.name +
      " เลือกได้ว่าจะหลบเข้าเรือนไทยส่วนตัว หรือออกไป " + picked.mitigationAction;
    announce(msg);
    return { ok: true, disaster: state.activeDisaster, message: msg };
  }

  function resolveDisaster(mode) {
    if (!state.activeDisaster || state.activeDisaster.resolved) {
      return { ok: false, message: "ขณะนี้ยังไม่มีเหตุภัยพิบัติที่ต้องรับมือ" };
    }
    var d = state.activeDisaster;
    var isHelp = (mode === "help");
    var merit = isHelp ? d.rewardMerit : Math.round(d.rewardMerit * 0.4);
    var coins = isHelp ? d.rewardCoins : Math.round(d.rewardCoins * 0.3);
    state.reputation += merit;
    state.disastersSurvived += 1;
    adjustCoins(coins);
    d.resolved = true;
    state.activeDisaster = null;
    addChronicleEntry(
      (isHelp ? "ร่วมกู้ภัยเหตุ " : "รอดพ้นเหตุ ") + d.name,
      isHelp ? d.mitigationAction : d.shelterDesc
    );
    saveState();
    playReal(isHelp ? "bell_temple" : "door_close", 0, 0.85);
    if (window.THRealAudio && typeof window.THRealAudio.stopAllAmbience === "function") {
      window.THRealAudio.stopAllAmbience();
    }
    var msg = isHelp
      ? "คุณออกไปช่วยชาวบ้านในเหตุ " + d.name + " สำเร็จ! ได้รับเกียรติยศ +" + merit + " และเบี้ยเลี้ยง " + formatEraCurrency(coins, d.eraId) + " บันทึกลงพงศาวดารแล้ว"
      : "คุณหลบภัยในเรือนไทยอย่างปลอดภัยจากเหตุ " + d.name + " ได้รับเกียรติยศ +" + merit + " และ " + formatEraCurrency(coins, d.eraId);
    announce(msg);
    return { ok: true, merit: merit, coins: coins, message: msg };
  }

  // ===== GRAND P2P MARKET + ANTI-DUPLICATION LEDGER =====
  function recordLedger(type, itemId, price) {
    var txId = "TX_" + Date.now() + "_" + Math.floor(Math.random() * 9000 + 1000);
    state.ledger.unshift({ txId: txId, type: type, itemId: itemId, price: price, ts: Date.now() });
    if (state.ledger.length > 80) state.ledger = state.ledger.slice(0, 80);
    return txId;
  }

  function hasProcessedTx(listingId) {
    for (var i = 0; i < state.ledger.length; i++) {
      if (state.ledger[i].type === "buy" && state.ledger[i].itemId === "LISTING:" + listingId) return true;
    }
    return false;
  }

  function listItemOnMarket(itemId, itemName, price) {
    var cleanPrice = Math.max(5, Math.min(5000, Math.round(Number(price) || 20)));
    var cleanName = String(itemName || itemId || "สินค้าพื้นบ้าน").slice(0, 60);
    var listingId = "MKT_" + Date.now() + "_" + Math.floor(Math.random() * 9000 + 1000);
    var alias = "ผู้เล่นประวัติศาสตร์";
    var uid = "local_player";
    var acctKey = "local_acct";
    try {
      if (window.THOnlineAccount && typeof window.THOnlineAccount.getProfile === "function") {
        var prof = window.THOnlineAccount.getProfile();
        if (prof && prof.accountName) alias = prof.accountName;
        if (prof && prof.uid) uid = prof.uid;
        if (prof && prof.acctKey) acctKey = prof.acctKey;
      }
    } catch (e) {}

    var listing = {
      id: listingId,
      sellerAlias: alias,
      sellerUid: uid,
      sellerAcctKey: acctKey,
      itemId: String(itemId || "craft_item"),
      itemName: cleanName,
      price: cleanPrice,
      eraId: getActiveEraId(),
      status: "open",
      ts: Date.now()
    };

    state.localMarketListings.unshift(listing);
    var txId = recordLedger("list", "LISTING:" + listingId, cleanPrice);
    saveState();

    // Sync to Firebase online_market if connected (uses existing firebase_rules_v15_0.json!)
    var syncedOnline = false;
    try {
      if (window.firebase && window.firebase.database && window.firebase.auth && window.firebase.auth().currentUser) {
        var realUid = window.firebase.auth().currentUser.uid;
        listing.sellerUid = realUid;
        window.firebase.database().ref("online_market/" + listingId).set({
          sellerAlias: listing.sellerAlias,
          sellerUid: realUid,
          sellerAcctKey: listing.sellerAcctKey,
          itemId: listing.itemId,
          itemName: listing.itemName,
          price: listing.price,
          status: "open",
          ts: listing.ts
        });
        syncedOnline = true;
      }
    } catch (e2) {}

    playReal("coins", 0.2, 0.8);
    var msg = "ตั้งขาย " + cleanName + " ราคา " + formatEraCurrency(cleanPrice) + " ลงตลาดกลางแล้ว (รหัสบัญชีกันปั๊มของ " + txId + ")";
    announce(msg);
    return { ok: true, listing: listing, txId: txId, syncedOnline: syncedOnline, message: msg };
  }

  function buyMarketListing(listingId) {
    if (hasProcessedTx(listingId)) {
      return { ok: false, message: "รายการนี้ถูกบันทึกในสมุดบัญชีกันปั๊มของแล้ว ไม่สามารถซื้อซ้ำได้" };
    }
    var target = null;
    for (var i = 0; i < state.localMarketListings.length; i++) {
      if (state.localMarketListings[i].id === listingId) {
        target = state.localMarketListings[i];
        break;
      }
    }
    if (!target || target.status !== "open") {
      return { ok: false, message: "สินค้านี้ถูกซื้อไปแล้วหรือไม่อยู่ในตลาด" };
    }
    var coins = getCoins();
    if (coins < target.price) {
      return { ok: false, message: "เงินไม่พอ มี " + formatEraCurrency(coins) + " แต่สินค้านี้ราคา " + formatEraCurrency(target.price) };
    }

    adjustCoins(-target.price);
    target.status = "sold";
    var txId = recordLedger("buy", "LISTING:" + listingId, target.price);
    addChronicleEntry("ซื้อสินค้าตลาดกลาง: " + target.itemName, "จาก " + target.sellerAlias + " ราคา " + formatEraCurrency(target.price));
    saveState();

    // Update Firebase online_market atomically if online
    try {
      if (window.firebase && window.firebase.database && window.firebase.auth && window.firebase.auth().currentUser) {
        var buyerUid = window.firebase.auth().currentUser.uid;
        if (target.sellerUid && target.sellerUid !== buyerUid && target.sellerUid.indexOf("npc_") !== 0) {
          window.firebase.database().ref("online_market/" + listingId).update({
            status: "sold",
            buyerUid: buyerUid
          });
        }
      }
    } catch (e) {}

    playReal("coins", -0.2, 0.9);
    var msg = "ซื้อ " + target.itemName + " จาก " + target.sellerAlias + " สำเร็จ จ่าย " + formatEraCurrency(target.price) + " (รหัสใบเสร็จ " + txId + ")";
    announce(msg);
    return { ok: true, listing: target, txId: txId, message: msg };
  }

  // ===== DYNASTY LEGACY (สืบทอดมรดกตระกูลข้ามรุ่น) =====
  function passTorchToHeir() {
    if (state.reputation < 100 && state.missionsCompleted < 2 && state.disastersSurvived < 1) {
      return { ok: false, message: "ต้องมีชื่อเสียงอย่างน้อย 100 หรือทำภารกิจ 2 ครั้ง หรือรอดภัยพิบัติ 1 ครั้ง จึงจะสืบทอดมรดกตระกูลสู่รุ่นถัดไปได้" };
    }
    var curRank = getRankForRep(state.reputation, getActiveEraId());
    var heirloom = "มรดกรุ่นที่ " + state.dynastyGeneration + " (" + curRank.title + ")";
    state.dynastyHeirlooms.push(heirloom);
    state.dynastyGeneration += 1;
    state.dynastyBonusPct = Math.min(50, state.dynastyBonusPct + 10);
    addChronicleEntry("สืบทอดมรดกตระกูลสู่รุ่นที่ " + state.dynastyGeneration, "ส่งต่อ " + heirloom + " เพิ่มโบนัสรายได้ถาวรเป็น +" + state.dynastyBonusPct + "%");
    saveState();
    playReal("book", 0, 0.9);
    var msg = "สืบทอดมรดกตระกูลสู่รุ่นที่ " + state.dynastyGeneration + " เรียบร้อยแล้ว! ได้รับโบนัสรายได้และเกียรติยศถาวร +" + state.dynastyBonusPct + " เปอร์เซ็นต์";
    announce(msg);
    return { ok: true, generation: state.dynastyGeneration, bonusPct: state.dynastyBonusPct, message: msg };
  }

  // ===== THAI AUDIO RHYTHM & CRAFT MINIGAME (100% BLIND-PLAYABLE BY EAR) =====
  var rhythmSession = {
    active: false,
    craftName: "ตีดาบเหล็กน้ำพี้ตามจังหวะกลอง",
    beatsTotal: 6,
    beatIndex: 0,
    score: 0,
    windowOpen: false,
    timerId: null
  };

  function startRhythmMinigame(craftType) {
    stopRhythmMinigame(true);
    var names = {
      sword: "ตีดาบเหล็กน้ำพี้ตามจังหวะค้อนและกลอง",
      pottery: "ปั้นชามสังคโลกตามจังหวะกลองสุโขทัย",
      boat: "พายเรือยาวประเพณีตามจังหวะกลองยาว"
    };
    rhythmSession.active = true;
    rhythmSession.craftName = names[craftType] || names.sword;
    rhythmSession.beatsTotal = 6;
    rhythmSession.beatIndex = 0;
    rhythmSession.score = 0;
    rhythmSession.windowOpen = false;
    announce("เริ่มมินิเกม " + rhythmSession.craftName + " ฟังเสียงกลองนำ แล้วกดปุ่มตีจังหวะหรือกด Space ทันทีเมื่อได้ยินเสียงค้อนตี");

    var runBeat = function () {
      if (!rhythmSession.active) return;
      if (rhythmSession.beatIndex >= rhythmSession.beatsTotal) {
        finishRhythmMinigame();
        return;
      }
      rhythmSession.beatIndex += 1;
      var pan = (rhythmSession.beatIndex % 2 === 1) ? -0.4 : 0.4;
      playReal("drum_hit", pan, 0.9);
      rhythmSession.windowOpen = true;
      rhythmSession.timerId = setTimeout(function () {
        rhythmSession.windowOpen = false;
        rhythmSession.timerId = setTimeout(runBeat, 700);
      }, 950);
    };

    rhythmSession.timerId = setTimeout(runBeat, 700);
    return { ok: true, craftName: rhythmSession.craftName };
  }

  function tapRhythmBeat() {
    if (!rhythmSession.active) {
      return { ok: false, message: "ยังไม่ได้เริ่มมินิเกมจังหวะเสียง กดปุ่มเริ่มมินิเกมก่อนครับ" };
    }
    if (rhythmSession.windowOpen) {
      rhythmSession.score += 1;
      rhythmSession.windowOpen = false;
      playReal("forge_hit", 0, 0.95);
      var msg = "ตรงจังหวะ! คะแนน " + rhythmSession.score + " จาก " + rhythmSession.beatsTotal;
      announce(msg);
      return { ok: true, hit: true, score: rhythmSession.score, message: msg };
    }
    playReal("creak", 0, 0.5);
    return { ok: true, hit: false, score: rhythmSession.score, message: "เร็วหรือช้าไปนิด รอฟังเสียงกลองรอบถัดไป" };
  }

  function finishRhythmMinigame() {
    var sc = rhythmSession.score;
    var total = rhythmSession.beatsTotal;
    stopRhythmMinigame(true);
    var coins = sc * 15;
    if (sc >= 4) {
      state.rhythmWins += 1;
      coins += 30;
    }
    if (sc > state.rhythmBestScore) state.rhythmBestScore = sc;
    adjustCoins(coins);
    addChronicleEntry("ผลงานมินิเกมจังหวะเสียง: " + rhythmSession.craftName, "ทำคะแนนได้ " + sc + "/" + total);
    saveState();
    playReal("bell_temple", 0, 0.9);
    var msg = "จบมินิเกม " + rhythmSession.craftName + " ได้คะแนน " + sc + " จาก " + total + " รับรางวัล " + formatEraCurrency(coins);
    announce(msg);
    return { ok: true, score: sc, total: total, coins: coins, message: msg };
  }

  function stopRhythmMinigame(silent) {
    rhythmSession.active = false;
    rhythmSession.windowOpen = false;
    if (rhythmSession.timerId) {
      clearTimeout(rhythmSession.timerId);
      rhythmSession.timerId = null;
    }
    if (!silent) announce("หยุดมินิเกมจังหวะเสียงแล้ว");
  }

  // ===== ACCESSIBLE MODAL UI (Alt+M) =====
  var modalEl = null;

  function renderPanelBody() {
    if (!modalEl) return;
    var body = modalEl.querySelector("#th-depth-body");
    if (!body) return;
    var eid = getActiveEraId();
    var eraMeta = ERA_CURRENCY_META[eid] || ERA_CURRENCY_META.ayutthaya_mid;
    var curFaction = getFactionById(state.joinedFactionId);
    var curRank = getRankForRep(state.reputation, eid);
    var motionOn = window.THRealAudio && window.THRealAudio.motion ? window.THRealAudio.motion.isEnabled() : false;

    var html = [];
    html.push("<p><strong>ยุคปัจจุบัน:</strong> " + eraMeta.eraName + " | <strong>เงินในกระเป๋า:</strong> " + formatEraCurrency(getCoins(), eid) + " | <strong>ยศ:</strong> " + curRank.title + " (เกียรติยศ " + state.reputation + ") | <strong>ตระกูลรุ่นที่:</strong> " + state.dynastyGeneration + " (โบนัส +" + state.dynastyBonusPct + "%)</p>");

    // Section 1: Factions
    html.push("<h3>1. สังกัดกรมกองและสำนักตามประวัติศาสตร์</h3>");
    if (curFaction) {
      var aff = state.npcAffinity[curFaction.id] || 0;
      html.push("<p>สังกัดปัจจุบัน: " + curFaction.name + " (ผู้ดูแล: " + curFaction.npcName + ", ความสนิท: " + getAffinityLabel(aff) + " " + aff + " แต้ม)</p>");
      html.push("<button type='button' data-depth-act='mission'>ทำภารกิจกรมกอง: " + curFaction.missionTitle + "</button> ");
    }
    html.push("<div>");
    for (var i = 0; i < HISTORICAL_FACTIONS.length; i++) {
      var f = HISTORICAL_FACTIONS[i];
      html.push("<button type='button' data-depth-act='join' data-id='" + f.id + "'>เข้าสังกัด " + f.name + " (" + (ERA_CURRENCY_META[f.eraId] ? ERA_CURRENCY_META[f.eraId].eraName : f.eraId) + ")</button> ");
    }
    html.push("</div>");

    // Section 2: Disasters
    html.push("<h3>2. ภัยพิบัติและเหตุการณ์ประวัติศาสตร์จริง (สุโขทัยถึงปัจจุบัน)</h3>");
    if (state.activeDisaster && !state.activeDisaster.resolved) {
      html.push("<p><strong>กำลังเกิดเหตุ:</strong> " + state.activeDisaster.name + " (" + state.activeDisaster.yearLabel + ")</p>");
      html.push("<button type='button' data-depth-act='disaster_help'>ออกไปช่วยชาวบ้าน: " + state.activeDisaster.mitigationAction + "</button> ");
      html.push("<button type='button' data-depth-act='disaster_shelter'>หลบเข้าเรือนไทยส่วนตัว</button>");
    } else {
      html.push("<p>รอดและช่วยกู้ภัยพิบัติประวัติศาสตร์มาแล้ว " + state.disastersSurvived + " ครั้ง</p>");
      html.push("<button type='button' data-depth-act='disaster_trigger'>จำลองเกิดภัยพิบัติประวัติศาสตร์ในยุคนี้</button>");
    }

    // Section 3: Grand Market
    html.push("<h3>3. ตลาดกลางผู้เล่นและสมุดบัญชีกันปั๊มของ</h3>");
    html.push("<button type='button' data-depth-act='market_list_sample'>ตั้งขายผ้าไหม/สินค้าฝีมือลงตลาดกลาง (" + formatEraCurrency(45, eid) + ")</button>");
    html.push("<ul>");
    for (var m = 0; m < state.localMarketListings.length; m++) {
      var item = state.localMarketListings[m];
      if (item.status !== "open") continue;
      html.push("<li>" + item.itemName + " โดย " + item.sellerAlias + " ราคา " + formatEraCurrency(item.price, eid) +
        " <button type='button' data-depth-act='market_buy' data-id='" + item.id + "'>ซื้อสินค้านี้</button></li>");
    }
    html.push("</ul>");

    // Section 4: Audio Rhythm Minigame & Motion Controls
    html.push("<h3>4. มินิเกมจังหวะเสียงไทย และการเขย่ามือถือ</h3>");
    html.push("<button type='button' data-depth-act='rhythm_start' data-id='sword'>เริ่มตีดาบเหล็กน้ำพี้ตามเสียงกลอง</button> ");
    html.push("<button type='button' data-depth-act='rhythm_start' data-id='pottery'>เริ่มปั้นสังคโลกตามเสียงกลอง</button> ");
    html.push("<button type='button' data-depth-act='rhythm_tap'>ตีจังหวะ! (กดเมื่อได้ยินเสียงกลอง)</button> ");
    html.push("<button type='button' data-depth-act='motion_toggle'>" + (motionOn ? "ปิดการเขย่ามือถือ (เปิดอยู่)" : "เปิดการเขย่ามือถือ (ปิดอยู่ ปลอดภัยต่อ VoiceOver)") + "</button>");

    // Section 5: Chronicle & Dynasty
    html.push("<h3>5. สมุดพงศาวดารชีวิตและการสืบทอดมรดกตระกูล</h3>");
    html.push("<button type='button' data-depth-act='dynasty_heir'>สืบทอดมรดกตระกูลสู่รุ่นถัดไป (รับโบนัสถาวร +10%)</button>");
    html.push("<ul>");
    var maxChr = Math.min(8, state.chronicle.length);
    for (var c = 0; c < maxChr; c++) {
      html.push("<li><strong>" + state.chronicle[c].title + ":</strong> " + state.chronicle[c].detail + "</li>");
    }
    html.push("</ul>");

    body.innerHTML = html.join("\n");
  }

  function ensureModal() {
    if (typeof document === "undefined") return null;
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.id = "th-historical-depth-modal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-label", "ระบบประวัติศาสตร์เชิงลึก กรมกอง ตลาดกลาง ภัยพิบัติ และพงศาวดาร");
    modalEl.style.cssText = "display:none;position:fixed;inset:0;z-index:99992;background:rgba(15,12,8,0.88);color:#fff8e7;overflow:auto;padding:18px;font-family:sans-serif;";
    modalEl.innerHTML = [
      "<div style='max-width:780px;margin:0 auto;background:#1e1912;border:2px solid #d4af37;border-radius:12px;padding:18px;'>",
      "<h2 id='th-depth-title' tabindex='-1'>ระบบประวัติศาสตร์เชิงลึก (Alt+M)</h2>",
      "<div id='th-depth-live' aria-live='polite' style='padding:8px;background:#2b2318;border-radius:6px;margin-bottom:10px;'>พร้อมใช้งานระบบกรมกอง ตลาดกลาง ภัยพิบัติ และพงศาวดาร</div>",
      "<button type='button' id='th-depth-close'>ปิดหน้าต่าง (Esc)</button>",
      "<div id='th-depth-body' style='margin-top:12px;'></div>",
      "</div>"
    ].join("");
    document.body.appendChild(modalEl);

    modalEl.querySelector("#th-depth-close").addEventListener("click", closePanel);
    modalEl.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("button[data-depth-act]") : null;
      if (!btn) return;
      var act = btn.getAttribute("data-depth-act");
      var id = btn.getAttribute("data-id");
      if (act === "join") joinFaction(id);
      else if (act === "mission") completeFactionMission();
      else if (act === "disaster_trigger") triggerHistoricalDisaster();
      else if (act === "disaster_help") resolveDisaster("help");
      else if (act === "disaster_shelter") resolveDisaster("shelter");
      else if (act === "market_list_sample") listItemOnMarket("craft_silk_" + Date.now(), "ผ้าทอและงานฝีมือพื้นบ้าน", 45);
      else if (act === "market_buy") buyMarketListing(id);
      else if (act === "rhythm_start") startRhythmMinigame(id);
      else if (act === "rhythm_tap") tapRhythmBeat();
      else if (act === "dynasty_heir") passTorchToHeir();
      else if (act === "motion_toggle" && window.THRealAudio && window.THRealAudio.motion) {
        var nextVal = !window.THRealAudio.motion.isEnabled();
        window.THRealAudio.motion.setEnabled(nextVal, function (statusText) {
          announce(statusText);
          renderPanelBody();
        });
        return;
      }
      renderPanelBody();
    });

    return modalEl;
  }

  function openPanel() {
    var el = ensureModal();
    if (!el) return;
    el.style.display = "block";
    renderPanelBody();
    playReal("book", 0, 0.75);
    var title = el.querySelector("#th-depth-title");
    if (title) title.focus();
    announce("เปิดหน้าต่างระบบประวัติศาสตร์เชิงลึก กรมกอง ตลาดกลาง ภัยพิบัติ และพงศาวดารแล้ว");
  }

  function closePanel() {
    stopRhythmMinigame(true);
    if (modalEl) modalEl.style.display = "none";
    announce("ปิดหน้าต่างระบบประวัติศาสตร์เชิงลึกแล้ว");
  }

  // Register Alt+M shortcut & shake callback
  if (typeof window !== "undefined") {
    window.addEventListener("keydown", function (ev) {
      if (ev.altKey && !ev.ctrlKey && !ev.metaKey && (ev.key === "m" || ev.key === "M")) {
        ev.preventDefault();
        if (modalEl && modalEl.style.display === "block") closePanel();
        else openPanel();
      } else if (ev.key === "Escape" && modalEl && modalEl.style.display === "block") {
        ev.preventDefault();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        ev.stopPropagation();
        if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
        closePanel();
        var stgHd = document.getElementById("lw-walk-stage");
        if (stgHd) { try { stgHd.focus(); } catch (_) {} }
      } else if (ev.code === "Space" && rhythmSession.active) {
        ev.preventDefault();
        tapRhythmBeat();
      }
    });

    if (window.THRealAudio && window.THRealAudio.motion) {
      window.THRealAudio.motion.onShake(function () {
        if (rhythmSession.active) {
          tapRhythmBeat();
        } else {
          playReal("bell_temple", 0, 0.75);
          announce("ตรวจจับการเขย่ามือถือสำเร็จ");
        }
      });
    }
  }

  window.THHistoricalDepth = {
    VERSION: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    ERA_CURRENCY_META: ERA_CURRENCY_META,
    HISTORICAL_FACTIONS: HISTORICAL_FACTIONS,
    HISTORICAL_DISASTERS: HISTORICAL_DISASTERS,
    getState: function () { return state; },
    formatEraCurrency: formatEraCurrency,
    getRankForRep: getRankForRep,
    getAffinityLabel: getAffinityLabel,
    joinFaction: joinFaction,
    completeFactionMission: completeFactionMission,
    triggerHistoricalDisaster: triggerHistoricalDisaster,
    resolveDisaster: resolveDisaster,
    listItemOnMarket: listItemOnMarket,
    buyMarketListing: buyMarketListing,
    passTorchToHeir: passTorchToHeir,
    startRhythmMinigame: startRhythmMinigame,
    tapRhythmBeat: tapRhythmBeat,
    finishRhythmMinigame: finishRhythmMinigame,
    stopRhythmMinigame: stopRhythmMinigame,
    addChronicleEntry: addChronicleEntry,
    openPanel: openPanel,
    closePanel: closePanel
  };
})();
