/**
 * THAI HISTORY - LIFE THROUGH TIME
 * Real Thailand Geo-Historical Explorer, Era Transit, Stamps, Jobs, Friends & Dual-Sensory Blind+Sighted Map (v19.1.0)
 * 100% Original Code — Inspired by accessible real-map audio explorers, built for Thai History across 12 Eras
 * with full Dual-Sensory Parity (Screen Reader / Audio for Blind Players + Live Interactive 2D Visual Map for Sighted Players).
 * Map links support Google Maps & OpenStreetMap (ODbL attribution).
 */
(function () {
  "use strict";

  var VERSION = "30.0.0";
  var STORAGE_KEY = "th_geo_explorer_v18_0";

  // 16 Real Thailand Historical Sites with authentic WGS84 coordinates (lat, lng)
  var REAL_THAI_SITES = [
    { id: "sukhothai", name: "อุทยานประวัติศาสตร์สุโขทัย", en: "Sukhothai Historical Park", province: "สุโขทัย", era: "สุโขทัย", lat: 17.0185, lng: 99.7037, stamp: "ตราพ่อขุนรามคำแหง", fact: "ราชธานีแห่งแรกของอาณาจักรสุโขทัย แหล่งกำเนิดลายสือไทย พ.ศ. 1826" },
    { id: "sisatchanalai", name: "อุทยานประวัติศาสตร์ศรีสัชนาลัย", en: "Si Satchanalai Historical Park", province: "สุโขทัย", era: "สุโขทัย", lat: 17.4317, lng: 99.7847, stamp: "ตราเตาทุเรียงสังคโลก", fact: "เมืองลูกหลวงและศูนย์กลางผลิตเครื่องสังคโลกส่งออกทั่วภูมิภาค" },
    { id: "phitsanulok", name: "วัดพระศรีรัตนมหาธาตุ (พิษณุโลก)", en: "Phitsanulok Old City", province: "พิษณุโลก", era: "อยุธยาตอนต้น", lat: 16.8236, lng: 100.2624, stamp: "ตราพระพุทธชินราช", fact: "เมืองสองแคว จุดยุทธศาสตร์สำคัญเชื่อมต่อภาคเหนือและภาคกลาง" },
    { id: "ayutthaya", name: "อุทยานประวัติศาสตร์พระนครศรีอยุธยา", en: "Ayutthaya Historical Park", province: "พระนครศรีอยุธยา", era: "อยุธยา", lat: 14.3532, lng: 100.5689, stamp: "ตราวัดพระศรีสรรเพชญ์", fact: "ราชธานี 417 ปี ศูนย์กลางการค้าสำเภานานาชาติแห่งอุษาคเนย์" },
    { id: "lopburi", name: "พระนารายณ์ราชนิเวศน์ (ละโว้)", en: "King Narai's Palace, Lopburi", province: "ลพบุรี", era: "อยุธยาตอนกลาง", lat: 14.8005, lng: 100.6101, stamp: "ตราหอดูดาวละโว้", fact: "ราชธานีแห่งที่สองในสมัยสมเด็จพระนารายณ์มหาราช แหล่งทูตและดาราศาสตร์" },
    { id: "bangrachan", name: "ค่ายบางระจัน", en: "Bang Rachan Camp", province: "สิงห์บุรี", era: "อยุธยาตอนปลาย", lat: 14.8194, lng: 100.2896, stamp: "ตราวีรชนบางระจัน", fact: "สัญลักษณ์ความสามัคคีของชาวบ้านในการปกป้องถิ่นฐาน" },
    { id: "thonburi", name: "พระราชวังเดิมและวัดอรุณฯ (กรุงธนบุรี)", en: "Thonburi Palace & Wat Arun", province: "กรุงเทพมหานคร (ฝั่งธนบุรี)", era: "ธนบุรี", lat: 13.7438, lng: 100.4904, stamp: "ตราพระราชวังเดิมธนบุรี", fact: "ราชธานีที่สมเด็จพระเจ้าตากสินมหาราชทรงสถาปนาเพื่อกอบกู้เอกราช" },
    { id: "rattanakosin", name: "เกาะรัตนโกสินทร์และพระบรมมหาราชวัง", en: "Rattanakosin & Grand Palace", province: "กรุงเทพมหานคร", era: "รัตนโกสินทร์", lat: 13.7500, lng: 100.4913, stamp: "ตราวัดพระศรีรัตนศาสดาราม", fact: "ศูนย์กลางกรุงรัตนโกสินทร์ตั้งแต่ พ.ศ. 2325 จนถึงปัจจุบัน" },
    { id: "nonthaburi", name: "ศาลากลางจังหวัดนนทบุรีหลังเก่าและท่าน้ำนนท์", en: "Old Nonthaburi City Hall", province: "นนทบุรี", era: "ปฏิรูป ร.5", lat: 13.8424, lng: 100.4912, stamp: "ตราเรือนไม้สักท่าน้ำนนท์", fact: "อาคารไม้สักสถาปัตยกรรมยุครัชกาลที่ 5 ริมแม่น้ำเจ้าพระยา" },
    { id: "chiangmai", name: "คูเมืองเชียงใหม่และเวียงกุมกาม", en: "Chiang Mai Old City", province: "เชียงใหม่", era: "ล้านนา", lat: 18.7883, lng: 98.9853, stamp: "ตราพระธาตุดอยสุเทพ", fact: "ราชธานีแห่งอาณาจักรล้านนา ก่อตั้งโดยพญามังรายเมื่อ พ.ศ. 1839" },
    { id: "nakhonsithammarat", name: "วัดพระมหาธาตุวรมหาวิหาร", en: "Nakhon Si Thammarat", province: "นครศรีธรรมราช", era: "ตามพรลิงก์-ศรีวิชัย", lat: 8.4119, lng: 99.9665, stamp: "ตราพระบรมธาตุเมืองนคร", fact: "ศูนย์กลางพระพุทธศาสนาและการค้าทางทะเลภาคใต้โบราณ" },
    { id: "phimai", name: "อุทยานประวัติศาสตร์พิมาย", en: "Phimai Historical Park", province: "นครราชสีมา", era: "ทวารวดี-ขอมโบราณ", lat: 15.2207, lng: 102.4937, stamp: "ตราปราสาทหินพิมาย", fact: "ปราสาทหินทรายที่ใหญ่ที่สุดในประเทศไทย เชื่อมเส้นทางราชมรรคาโบราณ" },
    { id: "kanchanaburi", name: "สะพานข้ามแม่น้ำแควและช่องเขาขาด", en: "River Kwai Bridge, Kanchanaburi", province: "กาญจนบุรี", era: "สงครามโลกครั้งที่ 2", lat: 14.0410, lng: 99.5038, stamp: "ตราสะพานข้ามแม่น้ำแคว", fact: "อนุสรณ์สถานทางประวัติศาสตร์สมัยสงครามโลกครั้งที่ 2 และบทเรียนแห่งสันติภาพ" },
    { id: "hua_lamphong", name: "สถานีรถไฟกรุงเทพ (หัวลำโพง)", en: "Hua Lamphong Station", province: "กรุงเทพมหานคร", era: "พัฒนาคมนาคมไทย", lat: 13.7392, lng: 100.5170, stamp: "ตราหัวรถจักรไอน้ำสยาม", fact: "ศูนย์กลางการรถไฟไทยเปิดใช้งานตั้งแต่ พ.ศ. 2459" },
    { id: "si_am_transit", name: "ศูนย์กลางรถไฟฟ้าสยาม-บางซื่อ (ยุคปัจจุบัน)", en: "Bangkok Modern Transit Hub", province: "กรุงเทพมหานคร", era: "ไทยร่วมสมัยปัจจุบัน", lat: 13.7460, lng: 100.5347, stamp: "ตรารถไฟฟ้าข้ามยุคปัจจุบัน", fact: "โครงข่ายคมนาคมสมัยใหม่ของกรุงเทพฯ และปริมณฑล เชื่อมต่อทุกภูมิภาค" },
    { id: "chonburi_port", name: "ท่าเรือแหลมฉบังและชายฝั่งตะวันออก", en: "Eastern Seaboard Port", province: "ชลบุรี", era: "เศรษฐกิจยุคใหม่", lat: 13.0827, lng: 100.8833, stamp: "ตราเรือสินค้าตะวันออก", fact: "ประตูการค้าทางทะเลสมัยใหม่ของประเทศไทยสู่นานาชาติ" }
  ];

  // Era-Authentic Transit Modes
  var TRANSIT_MODES = [
    { id: "oxcart", name: "เกวียนและเดินเท้า", en: "Oxcart & Foot", speedKmh: 12, costPer100Km: 10, sfx: "footstep_dirt" },
    { id: "boat", name: "เรือสำเภาและเรือด่วนเจ้าพระยา", en: "Royal Junk & River Express", speedKmh: 35, costPer100Km: 25, sfx: "amb_river" },
    { id: "train", name: "รถไฟสายประวัติศาสตร์", en: "Historical Railway", speedKmh: 75, costPer100Km: 40, sfx: "drum_hit" },
    { id: "bts_mrt", name: "รถไฟฟ้า BTS / MRT / รถไฟความเร็วสูง", en: "BTS / MRT / High-Speed Rail", speedKmh: 180, costPer100Km: 65, sfx: "door_open" }
  ];

  // Real-Map Historical Jobs (inspired by City Audio Explorer real-map jobs)
  var REAL_MAP_JOBS = [
    { id: "royal_courier", name: "ม้าเร็วส่งสารหลวง", en: "Royal Courier", basePay: 65, baseExp: 55, desc: "ส่งพระราชสารและเอกสารสำคัญข้ามหัวเมืองตามระยะทางจริง" },
    { id: "rice_captain", name: "นายท้ายเรือค้าข้าว", en: "Rice Barge Captain", basePay: 80, baseExp: 65, desc: "ล่องเรือบรรทุกสินค้าและข้าวสารตามลำน้ำเจ้าพระยา" },
    { id: "sangkhalok_artisan", name: "ช่างปั้นสังคโลกและหัตถศิลป์", en: "Sangkhalok Artisan", basePay: 75, baseExp: 60, desc: "ส่งมอบเครื่องปั้นดินเผาและงานช่างไทยสู่ตลาดสำคัญ" },
    { id: "herbal_medic", name: "หมอสมุนไพรสัญจร", en: "Traveling Herbalist", basePay: 90, baseExp: 75, desc: "นำสมุนไพรและตำรายาไทยไปช่วยเหลือชาวบ้านต่างจังหวัด" },
    { id: "heritage_guide", name: "มัคคุเทศก์ประวัติศาสตร์", en: "Heritage Tour Guide", basePay: 95, baseExp: 85, desc: "นำคณะนักเรียนทั้งตาบอดและตาดีเที่ยวชมอุทยานประวัติศาสตร์" },
    { id: "transit_operator", name: "ผู้เดินรถไฟฟ้าสายวัฒนธรรม", en: "Cultural Transit Operator", basePay: 110, baseExp: 90, desc: "ขับเคลื่อนระบบขนส่งสมัยใหม่เชื่อมย่านประวัติศาสตร์ทั่วไทย" }
  ];

  function safeGet(k) {
    try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (_) { return null; }
  }
  function safeSet(k, v) {
    try { if (typeof localStorage !== "undefined") localStorage.setItem(k, v); return true; } catch (_) { return false; }
  }

  function defaultState() {
    return {
      version: VERSION,
      currentSiteId: "sukhothai",
      gender: "male", // male -> ครับ, female -> ค่ะ, neutral -> ""
      lang: "th", // th | en
      visualMapEnabled: true, // Dual-Sensory: Sighted players see live 2D visual map, Blind players get 100% audio/ARIA parity
      stamps: ["sukhothai"],
      jobId: "royal_courier",
      jobLevel: 1,
      jobExp: 0,
      activeMission: null,
      friends: [],
      totalKmTraveled: 0,
      lastLog: ""
    };
  }

  function loadState() {
    var def = defaultState();
    try {
      var raw = safeGet(STORAGE_KEY);
      if (!raw) return def;
      var p = JSON.parse(raw);
      if (!p || typeof p !== "object") return def;
      var m = Object.assign({}, def, p);
      if (!Array.isArray(m.stamps)) m.stamps = ["sukhothai"];
      if (!Array.isArray(m.friends)) m.friends = [];
      m.version = VERSION;
      return m;
    } catch (_) {
      return def;
    }
  }

  var state = loadState();

  var __lastGeoSyncTs = 0;
  function saveState() {
    safeSet(STORAGE_KEY, JSON.stringify(state));
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryOnlineAccount && typeof window.ThaiHistoryOnlineAccount.scheduleAutoSync === "function") {
        window.ThaiHistoryOnlineAccount.scheduleAutoSync();
      }
      if (typeof window !== "undefined" && window.ThaiHistoryOnline && typeof window.ThaiHistoryOnline.syncOnlineEvent === "function") {
        var now = Date.now();
        if (now - __lastGeoSyncTs >= 8000) {
          __lastGeoSyncTs = now;
          var stampsCount = Array.isArray(state.stamps) ? state.stamps.length : Object.keys(state.stamps || {}).length;
          window.ThaiHistoryOnline.syncOnlineEvent({
            presence: { era: "thailand_gps", room: String(state.currentSiteId || "bangkok"), activity: "geo_explorer" },
            leaderboardPoints: Math.round((state.totalKm || 0) + stampsCount * 80)
          });
        }
      }
    } catch (_) {}
  }

  // Dual-Buffer Live Region Announcer (City Audio Explorer technique: alternating live-a / live-b prevents VoiceOver/NVDA speech drops)
  var liveToggle = false;
  function announceDualBuffer(msg, prio) {
    var text = String(msg || "");
    state.lastLog = text;
    try {
      if (typeof document !== "undefined" && document.body) {
        var id = liveToggle ? "th-geo-live-a" : "th-geo-live-b";
        liveToggle = !liveToggle;
        var el = document.getElementById(id);
        if (!el) {
          el = document.createElement("div");
          el.id = id;
          el.setAttribute("aria-live", prio === "assertive" ? "assertive" : "polite");
          el.setAttribute("aria-atomic", "true");
          el.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;";
          document.body.appendChild(el);
        }
        el.textContent = "";
        el.textContent = text;
      }
      if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
        window.ThaiHistoryAnnouncer.announce(text, prio || "polite");
      }
    } catch (_) {}
  }

  function politeParticle() {
    if (state.gender === "female") return "ค่ะ";
    if (state.gender === "neutral") return "";
    return "ครับ";
  }

  function playSfx(id) {
    try {
      if (typeof window !== "undefined" && window.THRealAudio && typeof window.THRealAudio.playRealSfx === "function") {
        window.THRealAudio.playRealSfx(id, 0, 0.8, 0.05);
      }
    } catch (_) {}
  }

  function adjustGold(delta) {
    try {
      var raw = safeGet("th_living_world_v15_3");
      var w = raw ? JSON.parse(raw) : { gold: 0 };
      w.gold = Math.max(0, Number(w.gold || 0) + Math.floor(Number(delta) || 0));
      safeSet("th_living_world_v15_3", JSON.stringify(w));
      if (typeof window !== "undefined" && window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.reloadState === "function") {
        window.ThaiHistoryLivingWorld.reloadState();
      }
      return w.gold;
    } catch (_) {
      return 0;
    }
  }

  // Real Haversine Distance (km) & Compass Bearing
  function calcDistanceKm(lat1, lng1, lat2, lng2) {
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLng = (lng2 - lng1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }

  function calcBearingDir(lat1, lng1, lat2, lng2) {
    var dLng = (lng2 - lng1) * Math.PI / 180;
    var y = Math.sin(dLng) * Math.cos(lat2 * Math.PI / 180);
    var x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
            Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos(dLng);
    var deg = ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
    var dirsTh = ["ทิศเหนือ", "ทิศตะวันออกเฉียงเหนือ", "ทิศตะวันออก", "ทิศตะวันออกเฉียงใต้", "ทิศใต้", "ทิศตะวันตกเฉียงใต้", "ทิศตะวันตก", "ทิศตะวันตกเฉียงเหนือ"];
    var dirsEn = ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"];
    var idx = Math.round(deg / 45) % 8;
    return { deg: Math.round(deg), th: dirsTh[idx], en: dirsEn[idx] };
  }

  function getSite(siteId) {
    return REAL_THAI_SITES.find(function (s) { return s.id === siteId; }) || REAL_THAI_SITES[0];
  }

  function getExternalMapUrls(siteId) {
    var s = getSite(siteId || state.currentSiteId);
    return {
      googleMaps: "https://www.google.com/maps?q=" + s.lat + "," + s.lng,
      openStreetMap: "https://www.openstreetmap.org/?mlat=" + s.lat + "&mlon=" + s.lng + "#map=15/" + s.lat + "/" + s.lng
    };
  }

  // Inter-Province Real-Map Travel + Historical Stamp Collection
  function travelToSite(targetSiteId, transitId) {
    var from = getSite(state.currentSiteId);
    var to = getSite(targetSiteId);
    if (!to) return { ok: false, message: "ไม่พบสถานที่เป้าหมาย" };
    if (from.id === to.id) return { ok: false, message: "คุณอยู่ที่" + to.name + "อยู่แล้ว" + politeParticle() };

    var mode = TRANSIT_MODES.find(function (t) { return t.id === transitId; }) || TRANSIT_MODES[2];
    var km = calcDistanceKm(from.lat, from.lng, to.lat, to.lng);
    var dir = calcBearingDir(from.lat, from.lng, to.lat, to.lng);
    var discount = Math.min(0.4, state.stamps.length * 0.02);
    var fare = Math.max(5, Math.round((km / 100) * mode.costPer100Km * (1 - discount)));

    state.currentSiteId = to.id;
    state.totalKmTraveled = Math.round((state.totalKmTraveled + km) * 10) / 10;

    var newStamp = false;
    if (state.stamps.indexOf(to.id) < 0) {
      state.stamps.push(to.id);
      newStamp = true;
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.addExp === "function") {
          window.ThaiHistoryRPG.addExp(120, "สะสมตราประทับ " + to.stamp);
        }
      } catch (_) {}
    }

    // Complete active mission if destination matches
    var missionMsg = "";
    if (state.activeMission && state.activeMission.toId === to.id) {
      var m = state.activeMission;
      state.activeMission = null;
      adjustGold(m.pay);
      state.jobExp += m.exp;
      while (state.jobExp >= state.jobLevel * 120 && state.jobLevel < 100) {
        state.jobExp -= state.jobLevel * 120;
        state.jobLevel += 1;
      }
      try {
        if (typeof window !== "undefined" && window.ThaiHistoryRPG && typeof window.ThaiHistoryRPG.addExp === "function") {
          window.ThaiHistoryRPG.addExp(m.exp, "ภารกิจงานแผนที่จริง");
        }
      } catch (_) {}
      missionMsg = " | ส่งภารกิจสำเร็จ! รับ +" + m.pay + " เหรียญ และ +" + m.exp + " EXP (ระดับงาน Lv." + state.jobLevel + ")";
      playSfx("coins");
    }

    saveState();
    playSfx(mode.sfx || "door_open");
    var msg = "เดินทางโดย" + mode.name + " ไปทาง" + dir.th + " ระยะทางจริง " + km + " กม. ถึง " + to.name + " (จ." + to.province + ") แล้ว" + politeParticle() +
      " | เกร็ดประวัติศาสตร์: " + to.fact +
      (newStamp ? (" | ปลดล็อกแสตมป์ใหม่: " + to.stamp + "!") : "") +
      missionMsg;
    announceDualBuffer(msg, "assertive");
    return { ok: true, km: km, bearing: dir, fare: fare, newStamp: newStamp, site: to, message: msg };
  }

  // Real-Map Jobs & Point-to-Point Mission Generator
  function selectJob(jobId) {
    var j = REAL_MAP_JOBS.find(function (x) { return x.id === jobId; });
    if (!j) return { ok: false, message: "ไม่พบอาชีพนี้" };
    state.jobId = j.id;
    saveState();
    var msg = "เปลี่ยนงานแผนที่จริงเป็น " + j.name + " (Lv." + state.jobLevel + ") แล้ว" + politeParticle();
    announceDualBuffer(msg, "polite");
    return { ok: true, job: j, message: msg };
  }

  function startRealMapMission() {
    var from = getSite(state.currentSiteId);
    var others = REAL_THAI_SITES.filter(function (s) { return s.id !== from.id; });
    var dest = others[Math.floor(Math.random() * others.length)];
    var km = calcDistanceKm(from.lat, from.lng, dest.lat, dest.lng);
    var job = REAL_MAP_JOBS.find(function (x) { return x.id === state.jobId; }) || REAL_MAP_JOBS[0];
    var pay = Math.round(job.basePay + (km * 0.25) + (state.jobLevel * 8));
    var exp = Math.round(job.baseExp + (km * 0.2) + (state.jobLevel * 6));
    state.activeMission = {
      jobName: job.name,
      fromId: from.id,
      toId: dest.id,
      toName: dest.name,
      toProvince: dest.province,
      km: km,
      pay: pay,
      exp: exp
    };
    saveState();
    playSfx("book");
    var msg = "รับภารกิจงาน " + job.name + ": เดินทางจาก " + from.name + " ไปยัง " + dest.name + " (จ." + dest.province + " ระยะทางจริง " + km + " กม.) รางวัล " + pay + " เหรียญ และ " + exp + " EXP" + politeParticle();
    announceDualBuffer(msg, "assertive");
    return { ok: true, mission: state.activeMission, message: msg };
  }

  // Gender, Language & Friends Management
  function setGender(g) {
    if (g !== "male" && g !== "female" && g !== "neutral") return { ok: false, message: "ค่าเพศต้องเป็น male, female หรือ neutral" };
    state.gender = g;
    saveState();
    var msg = "ตั้งค่าคำลงท้ายเรียบร้อยแล้ว" + politeParticle();
    announceDualBuffer(msg, "polite");
    return { ok: true, gender: g, particle: politeParticle(), message: msg };
  }

  function setLang(l) {
    state.lang = (l === "en") ? "en" : "th";
    saveState();
    var msg = state.lang === "en" ? "Language switched to English (Bilingual Mode)." : ("สลับเป็นภาษาไทยเรียบร้อยแล้ว" + politeParticle());
    announceDualBuffer(msg, "polite");
    return { ok: true, lang: state.lang, message: msg };
  }

  function addFriend(friendName) {
    var clean = String(friendName || "").trim().slice(0, 28);
    if (!clean) return { ok: false, message: "กรุณาระบุชื่อเพื่อน" };
    if (state.friends.indexOf(clean) >= 0) return { ok: false, message: clean + " อยู่ในรายชื่อเพื่อนแล้ว" + politeParticle() };
    state.friends.push(clean);
    saveState();
    playSfx("coins");
    var msg = "เพิ่ม " + clean + " เข้าสู่รายชื่อเพื่อนแล้ว (มีเพื่อนทั้งหมด " + state.friends.length + " คน)" + politeParticle();
    announceDualBuffer(msg, "polite");
    return { ok: true, friends: state.friends.slice(), message: msg };
  }

  function removeFriend(friendName) {
    var idx = state.friends.indexOf(String(friendName || "").trim());
    if (idx < 0) return { ok: false, message: "ไม่พบชื่อนี้ในรายชื่อเพื่อน" };
    var removed = state.friends.splice(idx, 1)[0];
    saveState();
    var msg = "ลบ " + removed + " ออกจากรายชื่อเพื่อนแล้ว" + politeParticle();
    announceDualBuffer(msg, "polite");
    return { ok: true, friends: state.friends.slice(), message: msg };
  }

  // ===== DUAL-SENSORY LIVE 2D VISUAL MAP CANVAS (FOR SIGHTED PLAYERS + FAIR PLAY PARITY) =====
  function renderVisualMapCanvas(canvasEl, worldState, landmarks) {
    if (!canvasEl || typeof canvasEl.getContext !== "function") return false;
    var ctx = canvasEl.getContext("2d");
    if (!ctx) return false;
    var w = canvasEl.width || 420;
    var h = canvasEl.height || 220;
    var sz = (worldState && worldState.mapSize) ? Number(worldState.mapSize) : 140;
    var px = (worldState && typeof worldState.posX === "number") ? worldState.posX : Math.floor(sz / 2);
    var py = (worldState && typeof worldState.posY === "number") ? worldState.posY : Math.floor(sz / 2);

    // High-contrast dark historical parchment theme for sighted & low-vision players
    ctx.fillStyle = "#17202a";
    ctx.fillRect(0, 0, w, h);

    // Subtle grid lines
    ctx.strokeStyle = "#243447";
    ctx.lineWidth = 1;
    for (var gx = 0; gx < w; gx += 42) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
    for (var gy = 0; gy < h; gy += 44) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

    // Compass labels (N/S/E/W)
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("N เหนือ", w / 2 - 22, 14);
    ctx.fillText("S ใต้", w / 2 - 14, h - 6);
    ctx.fillText("W ตก", 6, h / 2);
    ctx.fillText("E ออก", w - 40, h / 2);

    // Draw Landmarks
    if (Array.isArray(landmarks)) {
      landmarks.forEach(function (lm) {
        var lx = Math.max(16, Math.min(w - 16, (lm.x / sz) * w));
        var ly = Math.max(18, Math.min(h - 18, (lm.y / sz) * h));
        ctx.fillStyle = lm.id === "river" ? "#38bdf8" : (lm.id === "temple" ? "#facc15" : (lm.id === "workshop" ? "#fb923c" : "#a78bfa"));
        ctx.beginPath();
        ctx.arc(lx, ly, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f8fafc";
        ctx.font = "11px sans-serif";
        ctx.fillText(String(lm.name || lm.id).slice(0, 12), lx + 9, ly + 4);
      });
    }

    // Draw Player Position (bright emerald beacon)
    var sx = Math.max(12, Math.min(w - 12, (px / sz) * w));
    var sy = Math.max(12, Math.min(h - 12, (py / sz) * h));
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#bbf7d0";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("คุณ (" + px + "," + py + ")", Math.min(w - 86, sx + 10), Math.max(24, sy - 8));
    return true;
  }

  // ===== INLINE / MODAL UI FOR GEO-HISTORICAL EXPLORER =====
  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  var activeTab = "map"; // map | jobs | stamps | friends | settings
  var hostEl = null;

  function getHost() {
    if (typeof document === "undefined") return null;
    var inline = document.getElementById("lw-inline-cockpit-panel");
    var lwMod = document.getElementById("lw-modal");
    if (inline && lwMod && lwMod.style.display === "block") {
      hostEl = inline;
      return inline;
    }
    if (!hostEl || hostEl.id !== "th-geo-modal") {
      hostEl = document.getElementById("th-geo-modal") || document.createElement("div");
      hostEl.id = "th-geo-modal";
      hostEl.setAttribute("role", "dialog");
      hostEl.setAttribute("aria-modal", "true");
      hostEl.style.cssText = "display:none;position:fixed;inset:0;z-index:100050;background:rgba(10,14,22,0.96);color:#f8fafc;overflow-y:auto;padding:18px;font-family:sans-serif;";
      if (!document.body.contains(hostEl)) document.body.appendChild(hostEl);
    }
    return hostEl;
  }

  function openGeoPanel(tabName) {
    if (tabName) activeTab = tabName;
    var h = getHost();
    if (!h) return;
    h.style.display = "block";
    if (!h._thGeoEscWired) {
      h._thGeoEscWired = true;
      h.addEventListener("keydown", function (ev) {
        if (ev && ev.key === "Escape") {
          ev.preventDefault();
          if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
          ev.stopPropagation();
          if (typeof window !== "undefined") window.__thEscConsumedAt = Date.now();
          closeGeoPanel();
        }
      });
    }
    renderPanel();
    var hd = h.querySelector("#th-geo-heading");
    if (hd) { try { hd.focus(); } catch (_) {} }
  }

  function closeGeoPanel() {
    if (hostEl) hostEl.style.display = "none";
    /* Pro Audio-Game Mode: silent clean return to walk stage */
    try {
      var stg = typeof document !== "undefined" ? document.getElementById("lw-walk-stage") : null;
      if (stg) stg.focus();
    } catch (_) {}
  }

  function renderPanel() {
    if (!hostEl) return;
    var cur = getSite(state.currentSiteId);
    var urls = getExternalMapUrls(cur.id);
    var tabs = [
      ["map", "แผนที่จริงประเทศไทย (" + REAL_THAI_SITES.length + " แห่ง)"],
      ["jobs", "งานและภารกิจแผนที่จริง (Lv." + state.jobLevel + ")"],
      ["stamps", "แสตมป์ประวัติศาสตร์ (" + state.stamps.length + "/" + REAL_THAI_SITES.length + ")"],
      ["friends", "เพื่อนของฉัน (" + state.friends.length + ")"],
      ["settings", "คำลงท้าย ภาษา และโหมดตาบอด/ตาดี"]
    ].map(function (t) {
      var act = activeTab === t[0];
      return '<button type="button" data-geo-tab="' + t[0] + '" style="margin:4px;padding:8px 12px;border-radius:8px;border:2px solid ' + (act ? "#38bdf8" : "#475569") + ';background:' + (act ? "#0c4a6e" : "#1e293b") + ';color:#fff;font-weight:bold;cursor:pointer;">' + esc(t[1]) + "</button>";
    }).join("");

    var body = "";
    if (activeTab === "map") {
      body += "<h3>พิกัดจริงปัจจุบัน: " + esc(cur.name) + " (จ." + esc(cur.province) + ")</h3>";
      body += "<p>พิกัด GPS จริง: " + cur.lat + ", " + cur.lng + " | ยุค: " + esc(cur.era) + " | สะสมระยะทางแล้ว: " + state.totalKmTraveled + " กม.</p>";
      body += "<p>เกร็ดประวัติศาสตร์: " + esc(cur.fact) + "</p>";
      body += '<p><a href="' + urls.googleMaps + '" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;margin-right:14px;">เปิดพิกัดจริงบน Google Maps</a> <a href="' + urls.openStreetMap + '" target="_blank" rel="noopener noreferrer" style="color:#4ade80;">เปิดพิกัดจริงบน OpenStreetMap (ODbL)</a></p>';
      body += "<h4>เดินทางข้ามจังหวัดด้วยพาหนะตามยุค</h4>";
      REAL_THAI_SITES.forEach(function (s) {
        if (s.id === cur.id) return;
        var km = calcDistanceKm(cur.lat, cur.lng, s.lat, s.lng);
        var dir = calcBearingDir(cur.lat, cur.lng, s.lat, s.lng);
        body += '<div style="border:1px solid #334155;padding:8px;margin:6px 0;border-radius:8px;"><strong>' + esc(s.name) + "</strong> (จ." + esc(s.province) + " | " + dir.th + " " + km + " กม.) ";
        body += '<button type="button" data-geo-go="' + s.id + '|oxcart" style="margin:2px;">เกวียน</button>';
        body += '<button type="button" data-geo-go="' + s.id + '|boat" style="margin:2px;">เรือ</button>';
        body += '<button type="button" data-geo-go="' + s.id + '|train" style="margin:2px;">รถไฟ</button>';
        body += '<button type="button" data-geo-go="' + s.id + '|bts_mrt" style="margin:2px;">รถไฟฟ้า/ความเร็วสูง</button>';
        body += "</div>";
      });
    } else if (activeTab === "jobs") {
      var curJob = REAL_MAP_JOBS.find(function (j) { return j.id === state.jobId; }) || REAL_MAP_JOBS[0];
      body += "<h3>งานจริงบนแผนที่ประเทศไทย: " + esc(curJob.name) + " (Lv." + state.jobLevel + ")</h3>";
      body += '<p><button type="button" data-geo-act="startMission" style="padding:10px 16px;background:#15803d;color:#fff;font-weight:bold;border:none;border-radius:8px;">รับภารกิจส่งของ/นำเที่ยวข้ามจังหวัดใหม่</button></p>';
      if (state.activeMission) {
        body += '<div style="border:2px solid #facc15;padding:10px;border-radius:8px;margin:8px 0;"><strong>ภารกิจปัจจุบัน:</strong> เดินทางไป ' + esc(state.activeMission.toName) + " (จ." + esc(state.activeMission.toProvince) + ", " + state.activeMission.km + " กม.) รางวัล " + state.activeMission.pay + " เหรียญ + " + state.activeMission.exp + ' EXP <button type="button" data-geo-go="' + state.activeMission.toId + '|train" style="margin-left:8px;">เดินทางไปส่งทันที (รถไฟ)</button></div>';
      }
      body += "<h4>เลือกเปลี่ยนสายงาน</h4>";
      REAL_MAP_JOBS.forEach(function (j) {
        body += '<div style="margin:6px 0;"><strong>' + esc(j.name) + "</strong> - " + esc(j.desc) + ' <button type="button" data-geo-job="' + j.id + '">เลือกงานนี้</button></div>';
      });
    } else if (activeTab === "stamps") {
      body += "<h3>สมุดแสตมป์ประวัติศาสตร์ไทย (" + state.stamps.length + " / " + REAL_THAI_SITES.length + " ดวง)</h3><ul>";
      REAL_THAI_SITES.forEach(function (s) {
        var got = state.stamps.indexOf(s.id) >= 0;
        body += "<li>[" + (got ? "เก็บแล้ว" : "ยังไม่พบ") + "] " + esc(s.stamp) + " - " + esc(s.name) + " (จ." + esc(s.province) + ")</li>";
      });
      body += "</ul>";
    } else if (activeTab === "friends") {
      body += "<h3>รายชื่อเพื่อนของฉัน (" + state.friends.length + " คน)</h3>";
      body += '<div style="margin:8px 0;"><input id="th-geo-friend-inp" type="text" placeholder="พิมพ์ชื่อเพื่อน..." style="padding:8px;" /> <button type="button" data-geo-act="addFriend" style="padding:8px 12px;">เพิ่มเพื่อน</button></div><ul>';
      if (state.friends.length === 0) body += "<li>ยังไม่มีรายชื่อเพื่อน พิมพ์ชื่อเพื่อนหรือใช้คำสั่ง /friend ชื่อเพื่อน เพื่อเพิ่มได้ทันที</li>";
      state.friends.forEach(function (f) {
        body += "<li>" + esc(f) + ' <button type="button" data-geo-rmfriend="' + esc(f) + '">ลบ</button></li>';
      });
      body += "</ul>";
    } else if (activeTab === "settings") {
      body += "<h3>ตั้งค่าคำลงท้าย ภาษา และโหมดเล่นร่วมกัน (คนตาบอด + คนตาดี)</h3>";
      body += "<p>คำลงท้ายปัจจุบัน: <strong>" + (politeParticle() || "กลาง") + "</strong> | ภาษา: <strong>" + (state.lang === "en" ? "English" : "ภาษาไทย") + "</strong> | แผนที่ภาพ 2 มิติสำหรับคนตาดี: <strong>" + (state.visualMapEnabled ? "เปิดอยู่" : "ปิดอยู่") + "</strong></p>";
      body += '<div style="margin:8px 0;"><button type="button" data-geo-gender="male">ผู้ชาย (ครับ)</button> <button type="button" data-geo-gender="female">ผู้หญิง (ค่ะ)</button> <button type="button" data-geo-gender="neutral">ไม่ระบุ</button></div>';
      body += '<div style="margin:8px 0;"><button type="button" data-geo-lang="th">ภาษาไทย</button> <button type="button" data-geo-lang="en">English</button> <button type="button" data-geo-act="toggleVisual">สลับแสดง/ซ่อนแผนที่ภาพ 2 มิติ (โหมดคนตาดี)</button></div>';
      body += '<p style="font-size:0.85rem;color:#94a3b8;">ข้อมูลพิกัดแผนที่จริงรองรับการเปิดดูบน Google Maps และ OpenStreetMap (© OpenStreetMap contributors, ODbL)</p>';
    }

    var prevGeoSel = "";
    try {
      var aeG = (typeof document !== "undefined") ? document.activeElement : null;
      if (aeG && hostEl.contains(aeG)) {
        if (aeG.id) prevGeoSel = "#" + aeG.id;
        else if (aeG.getAttribute("data-geo-tab")) prevGeoSel = '[data-geo-tab="' + aeG.getAttribute("data-geo-tab") + '"]';
        else if (aeG.getAttribute("data-geo-go")) prevGeoSel = '[data-geo-go="' + aeG.getAttribute("data-geo-go") + '"]';
        else prevGeoSel = "#th-geo-heading";
      }
    } catch (_) {}

    hostEl.innerHTML =
      '<div style="max-width:920px;margin:0 auto;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
      '<h2 id="th-geo-heading" tabindex="-1" style="margin:0;color:#38bdf8;">แผนที่จริงประเทศไทย การเดินทาง แสตมป์ และโหมดตาบอด+ตาดี (v' + VERSION + ")</h2>" +
      '<button type="button" data-geo-act="close" style="padding:8px 14px;background:#7f1d1d;color:#fff;border:none;border-radius:8px;font-weight:bold;">ปิดกลับไปเดิน (Esc)</button>' +
      "</div>" +
      '<div style="margin:10px 0;">' + tabs + "</div>" +
      '<div id="th-geo-fb" style="padding:8px 12px;background:#0f172a;border-radius:8px;margin-bottom:10px;color:#bae6fd;">' + esc(state.lastLog || "พร้อมออกเดินทางทั่วประเทศไทยบนแผนที่จริง") + "</div>" +
      body +
      "</div>";

    wirePanel();
    if (prevGeoSel) {
      try {
        var nextG = hostEl.querySelector(prevGeoSel) || hostEl.querySelector("#th-geo-heading");
        if (nextG && typeof nextG.focus === "function") nextG.focus();
      } catch (_) {}
    }
  }

  function wirePanel() {
    if (!hostEl) return;
    hostEl.querySelectorAll("[data-geo-tab]").forEach(function (b) {
      b.addEventListener("click", function () { activeTab = b.getAttribute("data-geo-tab"); renderPanel(); });
    });
    hostEl.querySelectorAll("[data-geo-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-geo-go").split("|");
        travelToSite(parts[0], parts[1]);
        renderPanel();
      });
    });
    hostEl.querySelectorAll("[data-geo-job]").forEach(function (b) {
      b.addEventListener("click", function () { selectJob(b.getAttribute("data-geo-job")); renderPanel(); });
    });
    hostEl.querySelectorAll("[data-geo-gender]").forEach(function (b) {
      b.addEventListener("click", function () { setGender(b.getAttribute("data-geo-gender")); renderPanel(); });
    });
    hostEl.querySelectorAll("[data-geo-lang]").forEach(function (b) {
      b.addEventListener("click", function () { setLang(b.getAttribute("data-geo-lang")); renderPanel(); });
    });
    hostEl.querySelectorAll("[data-geo-rmfriend]").forEach(function (b) {
      b.addEventListener("click", function () { removeFriend(b.getAttribute("data-geo-rmfriend")); renderPanel(); });
    });
    hostEl.querySelectorAll("[data-geo-act]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-geo-act");
        if (a === "close") { closeGeoPanel(); return; }
        if (a === "startMission") { startRealMapMission(); renderPanel(); return; }
        if (a === "addFriend") {
          var inp = hostEl.querySelector("#th-geo-friend-inp");
          addFriend(inp ? inp.value : "");
          renderPanel(); return;
        }
        if (a === "toggleVisual") {
          state.visualMapEnabled = !state.visualMapEnabled;
          saveState();
          announceDualBuffer("แผนที่ภาพ 2 มิติสำหรับคนตาดี: " + (state.visualMapEnabled ? "เปิดใช้งานแล้ว" : "ปิดใช้งานแล้ว"), "polite");
          renderPanel(); return;
        }
      });
    });
  }

  var api = {
    VERSION: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    REAL_THAI_SITES: REAL_THAI_SITES,
    TRANSIT_MODES: TRANSIT_MODES,
    REAL_MAP_JOBS: REAL_MAP_JOBS,
    getState: function () { return state; },
    getSite: getSite,
    calcDistanceKm: calcDistanceKm,
    calcBearingDir: calcBearingDir,
    getExternalMapUrls: getExternalMapUrls,
    travelToSite: travelToSite,
    selectJob: selectJob,
    startRealMapMission: startRealMapMission,
    setGender: setGender,
    setLang: setLang,
    politeParticle: politeParticle,
    addFriend: addFriend,
    removeFriend: removeFriend,
    announceDualBuffer: announceDualBuffer,
    renderVisualMapCanvas: renderVisualMapCanvas,
    openGeoPanel: openGeoPanel,
    closeGeoPanel: closeGeoPanel
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryGeoExplorer = api;
  }
})();
