/**
 * THAI HISTORY – LIFE THROUGH TIME
 * Thailand Real-World Time, Seasons, Lunar Calendar, Acoustics & Living World Engine (v30.1.0)
 * 100% Original Code — Pure Vanilla JavaScript, Zero External Dependencies, Spark 0-Baht Static Architecture.
 *
 * Features:
 * 1. Deterministic Dual Clock (1 real hour = 3 in-game days; 20 real minutes = 1 in-game day) + Real Asia/Bangkok (UTC+7)
 * 2. Astronomical Monthly Sunrise & Sunset for Thailand + 8 Day Periods
 * 3. Era-Aware Traditional Thai Timekeeping (โมง/ทุ่ม/ยาม for Sukhothai/Ayutthaya/Thonburi; 24h for Rattanakosin/Modern) + Chimes
 * 4. 3 Official Thai Meteorological Department Seasons + Regional Historical Weather & Geography
 * 5. Realistic Regional Celsius Temperature with Diurnal & Weather Curves
 * 6. Deterministic Thai Lunar Calendar (ข้างขึ้น/ข้างแรม), Wan Phra (วันพระ) & Monthly Festivals
 * 7. 4-Level Environmental Acoustics (outdoor / roofed / indoor_house / indoor_sealed)
 * 8. Wet-Ground Footstep Resolver & Mild Recoverable Body Weather Status (ตัวเปียก / เหนื่อยแดด)
 * 9. Thai Facility Opening Hours (ตลาดเช้า / ธนาคาร-พระคลัง-หอสมุด / วัด / ความท้าทายกลางคืน) & Accessible Readout (T)
 */
(function () {
  "use strict";

  var VERSION = "30.1.0";
  var SETTINGS_KEY = "th_world_time_settings_v30_1";

  // 1 real hour (3,600,000 ms) = 3 in-game days => 1 in-game day = 20 real minutes (1,200,000 ms)
  var IN_GAME_DAY_MS = 20 * 60 * 1000;
  var IN_GAME_HOUR_MS = IN_GAME_DAY_MS / 24; // 50,000 ms
  var BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
  // Deterministic epoch anchor so every player worldwide shares the exact same in-game date/time without server polling
  var GAME_EPOCH_UTC_MS = Date.UTC(2025, 0, 1, 0, 0, 0);

  var THAI_MONTHS = [
    "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
  ];
  var MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var THAI_WEEKDAYS = [
    "วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"
  ];

  // Authentic Thailand astronomical monthly average sunrise & sunset (minutes from midnight, Asia/Bangkok)
  // Longest daylight in June (~05:49 - 18:48), shortest daylight in December (~06:38 - 17:55)
  var THAI_SUN_TABLE = [
    { month: 1,  sunriseMin: 6 * 60 + 44, sunsetMin: 18 * 60 + 10 }, // Jan: 06:44 - 18:10
    { month: 2,  sunriseMin: 6 * 60 + 39, sunsetMin: 18 * 60 + 22 }, // Feb: 06:39 - 18:22
    { month: 3,  sunriseMin: 6 * 60 + 23, sunsetMin: 18 * 60 + 29 }, // Mar: 06:23 - 18:29
    { month: 4,  sunriseMin: 6 * 60 + 4,  sunsetMin: 18 * 60 + 32 }, // Apr: 06:04 - 18:32
    { month: 5,  sunriseMin: 5 * 60 + 51, sunsetMin: 18 * 60 + 38 }, // May: 05:51 - 18:38
    { month: 6,  sunriseMin: 5 * 60 + 49, sunsetMin: 18 * 60 + 48 }, // Jun: 05:49 - 18:48
    { month: 7,  sunriseMin: 5 * 60 + 57, sunsetMin: 18 * 60 + 49 }, // Jul: 05:57 - 18:49
    { month: 8,  sunriseMin: 6 * 60 + 5,  sunsetMin: 18 * 60 + 37 }, // Aug: 06:05 - 18:37
    { month: 9,  sunriseMin: 6 * 60 + 7,  sunsetMin: 18 * 60 + 17 }, // Sep: 06:07 - 18:17
    { month: 10, sunriseMin: 6 * 60 + 9,  sunsetMin: 17 * 60 + 58 }, // Oct: 06:09 - 17:58
    { month: 11, sunriseMin: 6 * 60 + 19, sunsetMin: 17 * 60 + 50 }, // Nov: 06:19 - 17:50
    { month: 12, sunriseMin: 6 * 60 + 38, sunsetMin: 17 * 60 + 55 }  // Dec: 06:38 - 17:55
  ];

  // 4-Level Real-World Acoustic Spaces
  var ACOUSTIC_SPACES = {
    outdoor: {
      level: "outdoor",
      tier: 1,
      label: "กลางแจ้งไม่มีหลังคา",
      shortLabel: "กลางแจ้ง",
      lowpassHz: 20000,
      exteriorGain: 1.0,
      windGain: 1.0,
      enterAnnouncement: "ก้าวออกสู่พื้นที่กลางแจ้ง ได้ยินเสียงลม ฝน และบรรยากาศรอบเมืองเต็มที่"
    },
    roofed: {
      level: "roofed",
      tier: 2,
      label: "พื้นที่ใต้หลังคา (ศาลา / ตลาดมีหลังคา / ชานเรือน)",
      shortLabel: "ใต้หลังคา",
      lowpassHz: 2200,
      exteriorGain: 0.72,
      windGain: 0.45,
      enterAnnouncement: "เข้าสู่พื้นที่ใต้หลังคา เสียงลมและสายฝนด้านนอกเริ่มลดความแรงลง"
    },
    indoor_house: {
      level: "indoor_house",
      tier: 3,
      label: "ภายในบ้านพัก / เรือนไทย",
      shortLabel: "ในบ้าน/เรือนไทย",
      lowpassHz: 900,
      exteriorGain: 0.38,
      windGain: 0.22,
      enterAnnouncement: "เข้าสู่ภายในบ้าน เสียงฝนและลมด้านนอกเบาลงอย่างชัดเจน บรรยากาศอบอุ่นสงบ"
    },
    indoor_sealed: {
      level: "indoor_sealed",
      tier: 4,
      label: "ภายในอาคารปิด (ธนาคาร / พระคลังหลวง / หอสมุด / ที่ทำการ)",
      shortLabel: "ในอาคารปิด",
      lowpassHz: 450,
      exteriorGain: 0.14,
      windGain: 0.08,
      enterAnnouncement: "เข้าสู่ภายในอาคารปิด เสียงสภาพอากาศภายนอกถูกกรองจนเงียบสงบ"
    }
  };

  // Regional Climate & Historical Geography Profiles (Thailand)
  var REGION_PROFILES = {
    sukhothai_north: {
      id: "sukhothai_north",
      regionName: "ภาคเหนือตอนล่างและเชิงเขาสุโขทัย",
      temps: {
        summer: { min: 25, max: 39 },
        rainy:  { min: 24, max: 33 },
        winter: { min: 15, max: 28 }
      },
      flavor: {
        summer: "อากาศร้อนแห้งตามเชิงเขาสุโขทัย แดดจ้าเหนือทุ่งและตระพังน้ำ",
        rainy:  "เมฆฝนลอยต่ำจากเขาหลวง สายน้ำไหลหลากลงตระพังและทำนบสรีดภงส์",
        winter: "อากาศหนาวเย็นจับใจยามเช้า หมอกขาวลอยอ้อยอิ่งเหนือกำแพงเมืองสุโขทัย"
      },
      rainBias: 0.0,
      fogBias: 0.35
    },
    ayutthaya_basin: {
      id: "ayutthaya_basin",
      regionName: "ที่ราบลุ่มเกาะเมืองกรุงศรีอยุธยา",
      temps: {
        summer: { min: 26, max: 39 },
        rainy:  { min: 25, max: 33 },
        winter: { min: 20, max: 31 }
      },
      flavor: {
        summer: "อากาศร้อนชื้นริมแม่น้ำเจ้าพระยา ลมตะเภาและลมว่าวพัดโชยเหนือเกาะเมือง",
        rainy:  "น้ำเหนือเริ่มหลากเต็มคุ้งน้ำ เรือพายและเรือสำเภาสัญจรคึกคักรอบเกาะเมือง",
        winter: "ลมหนาวอ่อนพัดผ่านทุ่งและคลอง ปลายฤดูฝนต้นหนาวเข้าสู่หน้าน้ำหลากและเรือแข่ง"
      },
      rainBias: 0.08,
      fogBias: 0.12
    },
    thonburi_estuary: {
      id: "thonburi_estuary",
      regionName: "ปากน้ำเจ้าพระยาและกรุงธนบุรี",
      temps: {
        summer: { min: 27, max: 38 },
        rainy:  { min: 25, max: 33 },
        winter: { min: 21, max: 31 }
      },
      flavor: {
        summer: "อากาศชื้นและมีลมทะเลพัดจากปากอ่าว น้ำขึ้นน้ำลงชัดเจนริมฝั่งธนบุรี",
        rainy:  "ฝนตกชุกสลับลมกระโชกจากปากน้ำเจ้าพระยา คลื่นน้ำซัดท่าน้ำตลอดวัน",
        winter: "ลมเย็นจากฝั่งแผ่นดินพัดเบาๆ ยามเช้า ริมน้ำธนบุรีอากาศสบายกำลังดี"
      },
      rainBias: 0.14,
      fogBias: 0.10
    },
    bangkok_metro: {
      id: "bangkok_metro",
      regionName: "พระนครและมหานครริมเจ้าพระยา",
      temps: {
        summer: { min: 27, max: 39 },
        rainy:  { min: 25, max: 34 },
        winter: { min: 21, max: 32 }
      },
      flavor: {
        summer: "มหานครริมแม่น้ำอากาศร้อนอบอ้าว แดดแรงกลางวันและอบอุ่นตลอดค่ำ",
        rainy:  "ฝนฟ้าคะนองและลมกระโชกแรงมักก่อตัวช่วงบ่ายถึงค่ำทั่วพระนคร",
        winter: "อากาศเย็นสบายช่วงเช้าสั้นๆ ในเดือนธันวาคมถึงมกราคม ลมแห้งพัดผ่านเมืองใหญ่"
      },
      rainBias: 0.10,
      fogBias: 0.06
    },
    lanna_north: {
      id: "lanna_north",
      regionName: "หุบเขาภาคเหนือล้านนา",
      temps: {
        summer: { min: 23, max: 37 },
        rainy:  { min: 23, max: 32 },
        winter: { min: 14, max: 27 }
      },
      flavor: {
        summer: "กลางวันแดดจัดในหุบเขา กลางคืนคลายร้อนได้ไว",
        rainy:  "ฝนตกชุ่มฉ่ำเหนือแนวเขาและแม่น้ำปิง อากาศสดชื่น",
        winter: "อากาศหนาวจัดยามรุ่งอรุณ หมอกลงหนาปกคลุมหุบเขาล้านนา"
      },
      rainBias: 0.05,
      fogBias: 0.42
    },
    isan_plateau: {
      id: "isan_plateau",
      regionName: "ที่ราบสูงภาคอีสาน",
      temps: {
        summer: { min: 25, max: 40 },
        rainy:  { min: 24, max: 33 },
        winter: { min: 15, max: 29 }
      },
      flavor: {
        summer: "แดดร้อนจัดและอากาศแห้งบนที่ราบสูง ลมร้อนพัดผ่านทุ่งกว้าง",
        rainy:  "สายฝนโปรยปรายเติมน้ำเต็มทุ่งนาเขียวขจีทั่วที่ราบสูง",
        winter: "ลมหนาวแห้งพัดแรงยามเช้า อุณหภูมิลดต่ำชัดเจน"
      },
      rainBias: -0.04,
      fogBias: 0.14
    },
    south_coastal: {
      id: "south_coastal",
      regionName: "คาบสมุทรภาคใต้ฝั่งทะเล",
      temps: {
        summer: { min: 26, max: 36 },
        rainy:  { min: 24, max: 32 },
        winter: { min: 24, max: 31 }
      },
      flavor: {
        summer: "แดดทะเลสดใส ลมมรสุมและลมบกสลับลมทะเลพัดเย็น",
        rainy:  "ลมมรสุมนำฝนตกหนักสลับแดดตามแนวชายฝั่งภาคใต้",
        winter: "มรสุมตะวันออกเฉียงเหนือพัดผ่าน มีฝนชายฝั่งและอากาศอบอุ่นชื้น"
      },
      rainBias: 0.22,
      fogBias: 0.08
    },
    east_coastal: {
      id: "east_coastal",
      regionName: "ชายฝั่งตะวันออกและสวนผลไม้",
      temps: {
        summer: { min: 26, max: 37 },
        rainy:  { min: 25, max: 32 },
        winter: { min: 21, max: 31 }
      },
      flavor: {
        summer: "ลมทะเลพัดคลายร้อนทั่วเมืองท่าและสวนผลไม้ภาคตะวันออก",
        rainy:  "ฝนชุกชุ่มฉ่ำตลอดแนวชายฝั่งตะวันออก น้ำท่าอุดมสมบูรณ์",
        winter: "อากาศเย็นกำลังดีในยามเช้า ลมทะเลพัดสงบ"
      },
      rainBias: 0.16,
      fogBias: 0.08
    }
  };

  // Weather Definitions
  var WEATHERS = {
    clear:        { id: "clear",        label: "ท้องฟ้าโปร่ง",         tempOffset: 0,  isRain: false, isHeavyRain: false, isWindy: false, isHotSun: false },
    hot_sun:      { id: "hot_sun",      label: "แดดจัดร้อนแรง",        tempOffset: 2,  isRain: false, isHeavyRain: false, isWindy: false, isHotSun: true  },
    morning_fog:  { id: "morning_fog",  label: "หมอกลงยามเช้า",        tempOffset: -1, isRain: false, isHeavyRain: false, isWindy: false, isHotSun: false },
    breeze:       { id: "breeze",       label: "ลมพัดเย็นสบาย",        tempOffset: -1, isRain: false, isHeavyRain: false, isWindy: true,  isHotSun: false },
    light_rain:   { id: "light_rain",   label: "ฝนตกปรอยๆ",            tempOffset: -3, isRain: true,  isHeavyRain: false, isWindy: false, isHotSun: false },
    heavy_rain:   { id: "heavy_rain",   label: "ฝนตกหนัก",             tempOffset: -4, isRain: true,  isHeavyRain: true,  isWindy: true,  isHotSun: false },
    thunderstorm: { id: "thunderstorm", label: "พายุฝนฟ้าคะนอง",       tempOffset: -5, isRain: true,  isHeavyRain: true,  isWindy: true,  isHotSun: false }
  };

  // Persisted Settings
  var settings = {
    autoTimeAnnounce: true,
    eraTimeChimes: true
  };

  function loadSettings() {
    try {
      if (typeof localStorage !== "undefined") {
        var raw = localStorage.getItem(SETTINGS_KEY);
        if (raw) {
          var p = JSON.parse(raw);
          if (p && typeof p === "object") {
            if (typeof p.autoTimeAnnounce === "boolean") settings.autoTimeAnnounce = p.autoTimeAnnounce;
            if (typeof p.eraTimeChimes === "boolean") settings.eraTimeChimes = p.eraTimeChimes;
          }
        }
      }
    } catch (_) {}
  }

  function saveSettings() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      }
    } catch (_) {}
  }

  loadSettings();

  // Runtime Watchers & Mild Body Weather State
  var runtime = {
    lastGameDayKey: "",
    lastRealDayKey: "",
    lastDayPeriodId: "",
    lastChimeMarkKey: "",
    lastWanPhraBellKey: "",
    lastAcousticLevel: "",
    lastThunderTs: 0,
    lastFestivalSfxKey: "",
    bodyStatus: "normal", // "normal" | "wet" | "sun_fatigue"
    wetExposureSteps: 0,
    sunExposureSteps: 0,
    timerId: null
  };

  function pad2(n) {
    var v = Math.floor(Number(n) || 0);
    return (v < 10 ? "0" : "") + v;
  }

  function formatMinutesHHMM(totalMin) {
    var m = ((Math.round(totalMin) % 1440) + 1440) % 1440;
    return pad2(Math.floor(m / 60)) + ":" + pad2(m % 60);
  }

  // ===== 1. DUAL CLOCK (IN-GAME DETERMINISTIC + REAL THAILAND ASIA/BANGKOK) =====
  function getRealThailandTime(nowMs) {
    var ts = typeof nowMs === "number" ? nowMs : Date.now();
    // Deterministic UTC+7 calendar calculation (identical across all browsers, iOS, Android, and Node VM)
    var bkk = new Date(ts + BANGKOK_OFFSET_MS);
    var yearCE = bkk.getUTCFullYear();
    var yearBE = yearCE + 543;
    var month = bkk.getUTCMonth() + 1;
    var day = bkk.getUTCDate();
    var weekdayIdx = bkk.getUTCDay();
    var hour = bkk.getUTCHours();
    var minute = bkk.getUTCMinutes();
    var second = bkk.getUTCSeconds();
    var dayKey = yearCE + "-" + pad2(month) + "-" + pad2(day);
    return {
      timeZone: "Asia/Bangkok",
      yearCE: yearCE,
      yearBE: yearBE,
      month: month,
      monthName: THAI_MONTHS[month - 1] || "มกราคม",
      day: day,
      weekdayName: THAI_WEEKDAYS[weekdayIdx] || "วันอาทิตย์",
      hour: hour,
      minute: minute,
      second: second,
      timeText: pad2(hour) + ":" + pad2(minute),
      dateText: (THAI_WEEKDAYS[weekdayIdx] || "") + "ที่ " + day + " " + (THAI_MONTHS[month - 1] || "") + " พ.ศ. " + yearBE,
      dayKey: dayKey
    };
  }

  function getInGameTime(nowMs) {
    var ts = typeof nowMs === "number" ? nowMs : Date.now();
    var elapsed = ts - GAME_EPOCH_UTC_MS;
    var totalGameDays = Math.floor(elapsed / IN_GAME_DAY_MS);
    var dayMs = ((elapsed % IN_GAME_DAY_MS) + IN_GAME_DAY_MS) % IN_GAME_DAY_MS;
    var totalMinutes = Math.floor((dayMs / IN_GAME_DAY_MS) * 1440);
    var hour = Math.floor(totalMinutes / 60) % 24;
    var minute = totalMinutes % 60;

    // 365-day deterministic Thai calendar year cycle
    var yearOffset = Math.floor(totalGameDays / 365);
    var dayOfYear = ((totalGameDays % 365) + 365) % 365; // 0..364
    var mIdx = 0;
    var rem = dayOfYear;
    while (mIdx < 11 && rem >= MONTH_DAYS[mIdx]) {
      rem -= MONTH_DAYS[mIdx];
      mIdx += 1;
    }
    var month = mIdx + 1;
    var day = rem + 1;
    var weekdayIdx = (((totalGameDays + 3) % 7) + 7) % 7; // Jan 1 2025 was Wednesday (3)
    var dayKey = "GD-" + totalGameDays;

    return {
      totalGameDays: totalGameDays,
      yearOffset: yearOffset,
      dayOfYear: dayOfYear + 1,
      month: month,
      monthName: THAI_MONTHS[month - 1] || "มกราคม",
      day: day,
      weekdayName: THAI_WEEKDAYS[weekdayIdx] || "วันพุธ",
      hour: hour,
      minute: minute,
      totalMinutes: totalMinutes,
      time24: pad2(hour) + ":" + pad2(minute),
      dateText: "วันที่ " + day + " " + (THAI_MONTHS[month - 1] || ""),
      dayKey: dayKey
    };
  }

  // ===== 2. ASTRONOMICAL SUNRISE / SUNSET & DAY PERIODS =====
  function getSunCycle(month, totalMinutes) {
    var row = THAI_SUN_TABLE[Math.max(0, Math.min(11, (Number(month) || 1) - 1))];
    var sr = row.sunriseMin;
    var ss = row.sunsetMin;
    var m = Number(totalMinutes) || 0;

    var id = "night";
    var label = "กลางคืน";
    var isNight = true;
    var isDaylight = false;

    if (m >= 240 && m < sr - 25) {
      id = "pre_dawn";
      label = "เช้ามืด";
      isNight = true;
      isDaylight = false;
    } else if (m >= sr - 25 && m < sr + 35) {
      id = "sunrise";
      label = "รุ่งอรุณ / พระอาทิตย์ขึ้น";
      isNight = false;
      isDaylight = true;
    } else if (m >= sr + 35 && m < 11 * 60 + 30) {
      id = "morning";
      label = "ช่วงสาย";
      isNight = false;
      isDaylight = true;
    } else if (m >= 11 * 60 + 30 && m < 13 * 60 + 30) {
      id = "noon";
      label = "เที่ยงวัน";
      isNight = false;
      isDaylight = true;
    } else if (m >= 13 * 60 + 30 && m < ss - 45) {
      id = "afternoon";
      label = "ช่วงบ่าย";
      isNight = false;
      isDaylight = true;
    } else if (m >= ss - 45 && m < ss + 15) {
      id = "sunset";
      label = "ยามเย็น / พระอาทิตย์ตก";
      isNight = false;
      isDaylight = true;
    } else if (m >= ss + 15 && m < ss + 65) {
      id = "dusk";
      label = "พลบค่ำ";
      isNight = true;
      isDaylight = false;
    } else {
      id = "night";
      label = "กลางคืน";
      isNight = true;
      isDaylight = false;
    }

    return {
      sunriseMin: sr,
      sunsetMin: ss,
      sunriseText: formatMinutesHHMM(sr),
      sunsetText: formatMinutesHHMM(ss),
      daylightMinutes: ss - sr,
      periodId: id,
      periodLabel: label,
      isNight: isNight,
      isDaylight: isDaylight
    };
  }

  // ===== 3. ERA-AWARE TRADITIONAL THAI TIMEKEEPING =====
  function isTraditionalTimeEra(eraId) {
    var e = String(eraId || "sukhothai").toLowerCase();
    return (
      e.indexOf("suvarnabhumi") === 0 ||
      e.indexOf("sukhothai") === 0 ||
      e.indexOf("ayutthaya") === 0 ||
      e.indexOf("thonburi") === 0
    );
  }

  function formatTraditionalThaiTime(hour, minute) {
    var h = ((Math.floor(Number(hour) || 0) % 24) + 24) % 24;
    var min = Math.max(0, Math.min(59, Math.floor(Number(minute) || 0)));
    var minPart = min > 0 ? (" " + min + " นาที") : "";
    var yam = "";
    var label = "";

    if (h === 6) {
      label = (min === 0) ? "ย่ำรุ่ง (6 โมงเช้า)" : ("6 โมงเช้า" + minPart);
    } else if (h >= 7 && h <= 11) {
      label = (h - 6) + " โมงเช้า" + minPart;
    } else if (h === 12) {
      label = "เที่ยงวัน" + minPart;
    } else if (h >= 13 && h <= 17) {
      label = "บ่าย " + (h - 12) + " โมง" + minPart;
    } else if (h === 18) {
      yam = "ยามหนึ่ง";
      label = (min === 0) ? "ย่ำค่ำ (ยามหนึ่ง)" : ("ย่ำค่ำ" + minPart + " (ยามหนึ่ง)");
    } else if (h >= 19 && h <= 23) {
      yam = h < 21 ? "ยามหนึ่ง" : "ยามสอง";
      label = (h - 18) + " ทุ่ม" + minPart + " (" + yam + ")";
    } else if (h === 0) {
      yam = "ยามสาม";
      label = (min === 0) ? "เที่ยงคืน (สองยาม / ยามสาม)" : ("เที่ยงคืน" + minPart + " (ยามสาม)");
    } else {
      yam = h < 3 ? "ยามสาม" : "ยามสี่";
      label = "ตี " + h + minPart + " (" + yam + ")";
    }

    return {
      label: label,
      yam: yam,
      isMajorMark: (h === 6 || h === 12 || h === 18 || h === 0)
    };
  }

  function formatEraDisplayTime(eraId, hour, minute, sunPeriodLabel) {
    var t24 = pad2(hour) + ":" + pad2(minute) + " น.";
    var useTrad = isTraditionalTimeEra(eraId);
    if (useTrad) {
      var trad = formatTraditionalThaiTime(hour, minute);
      return {
        isTraditional: true,
        traditionalText: trad.label,
        yam: trad.yam,
        time24: t24,
        displayText: trad.label + " (" + t24 + ")",
        chimeMarkHour: (hour === 6 || hour === 12 || hour === 18 || hour === 0) ? hour : -1
      };
    }
    return {
      isTraditional: false,
      traditionalText: "",
      yam: "",
      time24: t24,
      displayText: t24 + " (" + (sunPeriodLabel || "") + ")",
      chimeMarkHour: -1
    };
  }

  // ===== 4. 3 OFFICIAL THAI SEASONS (TMD) + REGION MAPPING + DETERMINISTIC WEATHER =====
  function getThaiSeason(month, day) {
    var m = Number(month) || 1;
    var d = Number(day) || 1;
    // Thai Meteorological Department (กรมอุตุนิยมวิทยา):
    // Summer: Feb 15 – May 14
    // Rainy:  May 15 – Oct 14
    // Winter: Oct 15 – Feb 14
    if ((m === 2 && d >= 15) || m === 3 || m === 4 || (m === 5 && d <= 14)) {
      return {
        id: "summer",
        name: "ฤดูร้อน",
        classicalName: "คิมหันตฤดู",
        dateRange: "กลางกุมภาพันธ์ถึงกลางพฤษภาคม"
      };
    }
    if ((m === 5 && d >= 15) || m === 6 || m === 7 || m === 8 || m === 9 || (m === 10 && d <= 14)) {
      return {
        id: "rainy",
        name: "ฤดูฝน",
        classicalName: "วสันตฤดู",
        dateRange: "กลางพฤษภาคมถึงกลางตุลาคม"
      };
    }
    return {
      id: "winter",
      name: "ฤดูหนาว",
      classicalName: "เหมันตฤดู",
      dateRange: "กลางตุลาคมถึงกลางกุมภาพันธ์"
    };
  }

  function resolveRegionProfile(eraId, cityId) {
    var e = String(eraId || "sukhothai").toLowerCase();
    var c = String(cityId || "").toLowerCase();

    if (c.indexOf("chiangmai") >= 0 || c.indexOf("lanna") >= 0 || c.indexOf("lampang") >= 0) return REGION_PROFILES.lanna_north;
    if (c.indexOf("korat") >= 0 || c.indexOf("khonkaen") >= 0 || c.indexOf("phimai") >= 0 || c.indexOf("isan") >= 0) return REGION_PROFILES.isan_plateau;
    if (c.indexOf("phuket") >= 0 || c.indexOf("songkhla") >= 0 || c.indexOf("nakhon") >= 0 || c.indexOf("chaiya") >= 0) return REGION_PROFILES.south_coastal;
    if (c.indexOf("chanthaburi") >= 0 || c.indexOf("bangkaja") >= 0 || c.indexOf("rayong") >= 0) return REGION_PROFILES.east_coastal;
    if (c.indexOf("skt") >= 0 || c.indexOf("sukhothai") >= 0 || c.indexOf("srisatchanalai") >= 0 || c.indexOf("phitsanulok") >= 0 || e.indexOf("sukhothai") === 0) {
      return REGION_PROFILES.sukhothai_north;
    }
    if (c.indexOf("ayu") >= 0 || c.indexOf("ayutthaya") >= 0 || e.indexOf("ayutthaya") === 0) {
      return REGION_PROFILES.ayutthaya_basin;
    }
    if (c.indexOf("thb") >= 0 || c.indexOf("thonburi") >= 0 || e.indexOf("thonburi") === 0) {
      return REGION_PROFILES.thonburi_estuary;
    }
    if (c.indexOf("rtk") >= 0 || c.indexOf("mod") >= 0 || c.indexOf("bangkok") >= 0 || e.indexOf("rattanakosin") === 0 || e.indexOf("modern") === 0) {
      return REGION_PROFILES.bangkok_metro;
    }
    return REGION_PROFILES.sukhothai_north;
  }

  function deterministicHash01(seedStr) {
    var h = 2166136261;
    for (var i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
  }

  function resolveWeather(gameTime, season, region, sun) {
    // Weather slot updates deterministically every 3 in-game hours so all players share identical weather
    var slot3h = Math.floor(gameTime.hour / 3);
    var r = deterministicHash01("THW|" + gameTime.totalGameDays + "|" + slot3h + "|" + region.id);
    var isFloodSeason = (region.id === "ayutthaya_basin" && (gameTime.month === 9 || gameTime.month === 10 || gameTime.month === 11));
    var w = WEATHERS.clear;

    if (season.id === "summer") {
      var stormChance = Math.max(0.05, 0.10 + region.rainBias * 0.5);
      if (r < stormChance && (gameTime.hour >= 14 && gameTime.hour <= 21)) {
        w = WEATHERS.thunderstorm; // พายุฤดูร้อน
      } else if (r < stormChance + 0.08) {
        w = WEATHERS.breeze;
      } else if (sun.isDaylight && gameTime.hour >= 10 && gameTime.hour <= 16 && r < 0.78) {
        w = WEATHERS.hot_sun;
      } else {
        w = WEATHERS.clear;
      }
    } else if (season.id === "rainy") {
      var pHeavy = Math.min(0.42, 0.24 + region.rainBias);
      var pStorm = Math.min(0.24, (gameTime.hour >= 13 && gameTime.hour <= 22 ? 0.16 : 0.09) + region.rainBias * 0.4);
      var pLight = 0.28;
      if (r < pStorm) w = WEATHERS.thunderstorm;
      else if (r < pStorm + pHeavy) w = WEATHERS.heavy_rain;
      else if (r < pStorm + pHeavy + pLight) w = WEATHERS.light_rain;
      else if (r < 0.88) w = WEATHERS.breeze;
      else w = WEATHERS.clear;
    } else {
      // Winter
      var pFog = (gameTime.hour >= 4 && gameTime.hour <= 8) ? Math.min(0.60, 0.22 + region.fogBias) : 0;
      var pSouthRain = (region.id === "south_coastal" || region.id === "thonburi_estuary") ? 0.22 : 0.04;
      if (r < pFog) w = WEATHERS.morning_fog;
      else if (r < pFog + pSouthRain) w = WEATHERS.light_rain;
      else if (r < pFog + pSouthRain + 0.44) w = WEATHERS.breeze;
      else w = WEATHERS.clear;
    }

    var localFlavor = region.flavor[season.id] || "";
    if (isFloodSeason) {
      localFlavor = "ช่วงหน้าน้ำหลากกรุงศรีอยุธยา (กันยายน–พฤศจิกายน) น้ำเจ้าพระยาเอ่อล้นตลิ่ง เรือพายและเรือค้าขายสัญจรคึกคัก";
    }

    return {
      id: w.id,
      label: w.label,
      tempOffset: w.tempOffset,
      isRain: w.isRain,
      isHeavyRain: w.isHeavyRain,
      isWindy: w.isWindy,
      isHotSun: w.isHotSun,
      isFloodSeason: isFloodSeason,
      atmosphereText: localFlavor
    };
  }

  // ===== 5. REALISTIC REGIONAL CELSIUS TEMPERATURE =====
  function computeRegionalTempC(region, season, gameTime, weather) {
    var range = (region.temps && region.temps[season.id]) || { min: 24, max: 35 };
    // Diurnal curve: coolest around 05:30 (330 min), warmest around 14:30 (870 min)
    var m = gameTime.totalMinutes;
    var phaseRad = ((m - 330) / 1440) * 2 * Math.PI;
    // cos shifted so min is at m=330 (0.0) and max is at m=870..1050 (1.0)
    var diurnal = (1 - Math.cos(phaseRad)) / 2;
    // Slight realistic asymmetry: peak sits closer to 14:30
    var baseTemp = range.min + (range.max - range.min) * diurnal;

    // Slight intra-winter cold snap in Dec–Jan for Bangkok/North
    if (season.id === "winter" && (gameTime.month === 12 || gameTime.month === 1)) {
      baseTemp -= 1.0;
    }
    // Weather offset (e.g., rain drops 3-5°C, hot sun raises +2°C)
    var finalTemp = Math.round(baseTemp + (weather.tempOffset || 0));
    return Math.max(10, Math.min(43, finalTemp));
  }

  // ===== 6. THAI LUNAR CALENDAR, WAN PHRA (วันพระ) & FESTIVALS =====
  function getLunarInfo(totalGameDays, month) {
    // Deterministic 30-day Thai lunar cycle: 1..15 = ขึ้น 1-15 ค่ำ, 16..30 = แรม 1-15 ค่ำ
    var lunarIndex = ((totalGameDays % 30) + 30) % 30; // 0..29
    var isWaxing = lunarIndex < 15;
    var phaseDay = isWaxing ? (lunarIndex + 1) : (lunarIndex - 14); // 1..15
    var phaseLabel = (isWaxing ? "ขึ้น " : "แรม ") + phaseDay + " ค่ำ";

    // Wan Phra: ขึ้น 8 ค่ำ, ขึ้น 15 ค่ำ, แรม 8 ค่ำ, แรม 15 ค่ำ (or แรม 14 ค่ำ on odd lunar months)
    var isOddMonth = (Number(month) || 1) % 2 === 1;
    var isWanPhra = (
      phaseDay === 8 ||
      phaseDay === 15 ||
      (!isWaxing && isOddMonth && phaseDay === 14)
    );

    var lunarName = phaseLabel;
    if (isWaxing && phaseDay === 15) lunarName += " (วันเพ็ญ)";
    else if (!isWaxing && phaseDay === 15) lunarName += " (วันเดือนดับ)";

    return {
      isWaxing: isWaxing,
      phaseDay: phaseDay,
      phaseLabel: phaseLabel,
      fullLabel: lunarName + (isWanPhra ? " — วันพระ" : ""),
      isWanPhra: isWanPhra,
      templeXpBonusPct: isWanPhra ? 50 : 0,
      templeXpBonusFlat: isWanPhra ? 25 : 0,
      wanPhraNote: isWanPhra
        ? "วันนี้เป็นวันพระ ชาวบ้านนำปิ่นโตมาทำบุญตักบาตรและฟังเทศน์ที่วัด (ได้รับโบนัสความรู้และ XP พิเศษที่วัด +25 XP)"
        : ""
    };
  }

  function getMonthlyFestival(month, lunar) {
    var m = Number(month) || 1;
    if (m === 4) {
      return {
        id: "songkran",
        name: "ประเพณีสงกรานต์และปีใหม่ไทย",
        sfx: "water_splash",
        ambienceBoost: null,
        desc: "เสียงสาดน้ำและรดน้ำดำหัวผู้ใหญ่ดังครึกครื้นทั่วเมือง ชาวบ้านก่อพระเจดีย์ทรายที่วัด"
      };
    }
    if (m === 5) {
      return {
        id: "ploughing",
        name: "พระราชพิธีพืชมงคลแรกนาขวัญ",
        sfx: "drum_hit",
        ambienceBoost: null,
        desc: "เข้าสู่ฤดูทำนา ชาวบ้านเตรียมเมล็ดพันธุ์ข้าวและทำขวัญข้าวต้อนรับฝนแรก"
      };
    }
    if (m === 7) {
      return {
        id: "khao_phansa",
        name: "วันอาสาฬหบูชาและเทศกาลเข้าพรรษา",
        sfx: "bell_temple",
        ambienceBoost: null,
        desc: "ขบวนแห่เทียนพรรษาและผ้าอาบน้ำฝนงดงามตระการตา พระสงฆ์จำพรรษาและสาธยายธรรม"
      };
    }
    if (m === 11) {
      return {
        id: "loy_krathong",
        name: "ประเพณีลอยกระทงและฤดูน้ำหลาก",
        sfx: "water_splash",
        ambienceBoost: "river",
        desc: (lunar && lunar.isWaxing && lunar.phaseDay === 15)
          ? "คืนวันเพ็ญเดือนสิบสอง น้ำเต็มตลิ่ง แสงเทียนกระทงลอยสว่างไสวทั่วคุ้งน้ำเจ้าพระยา"
          : "ช่วงเดือนสิบสองน้ำหลากเต็มตลิ่ง ชาวบ้านประดิษฐ์กระทงใบตองและจัดงานริมแม่น้ำ"
      };
    }
    if (m === 1 || m === 12) {
      return {
        id: "thai_newyear_trut",
        name: "เทศกาลตรุษไทยและเฉลิมฉลองส่งท้ายปี",
        sfx: "bell_temple",
        ambienceBoost: null,
        desc: "บรรยากาศเฉลิมฉลองรับลมหนาว ทำบุญตักบาตรและสังสรรค์ในชุมชน"
      };
    }
    return null;
  }

  // ===== 7. 4-LEVEL ENVIRONMENTAL ACOUSTICS =====
  function resolveAcousticSpace(ctx) {
    var info = ctx || {};
    var roomId = String(info.indoorRoom || info.roomId || "").toLowerCase();
    var districtId = String(info.districtId || "").toLowerCase();
    var inHouse = Boolean(info.inHouse);
    var isIndoor = Boolean(info.indoorRoom || info.indoor);

    // Level 3: Personal house / Thai house / inn
    if (inHouse || roomId === "house" || roomId === "homestead_house" || roomId === "inn" || roomId === "home") {
      return ACOUSTIC_SPACES.indoor_house;
    }
    // Level 4: Sealed buildings (bank / royal treasury / library / office / palace hall)
    if (
      roomId === "bank" || roomId === "treasury" || roomId === "library" ||
      roomId === "office" || roomId === "palace" || roomId === "academy" || roomId === "royal_bank"
    ) {
      return ACOUSTIC_SPACES.indoor_sealed;
    }
    // Level 2: Roofed semi-open Thai structures (market, temple pavilion, workshop, stable)
    if (
      isIndoor && (
        roomId === "market" || roomId === "temple" || roomId === "workshop" ||
        roomId === "stable" || roomId === "pavilion" || roomId === "sala" || roomId === "shrine"
      )
    ) {
      return ACOUSTIC_SPACES.roofed;
    }
    // Ruins interior behaves like enclosed house/chamber
    if (isIndoor && (roomId === "ruins" || roomId === "dungeon")) {
      return ACOUSTIC_SPACES.indoor_house;
    }
    // Standing right under roofed landmark porch if flagged
    if (info.underRoof || districtId === "sala") {
      return ACOUSTIC_SPACES.roofed;
    }
    // Level 1: Fully outdoor (square, river, wilds, road, outdoor courtyard)
    return ACOUSTIC_SPACES.outdoor;
  }

  // ===== 8. FOOTSTEP WET-GROUND & MILD BODY WEATHER STATUS =====
  function resolveFootstepSurface(baseSurface, snapshot) {
    var base = String(baseSurface || "dirt").toLowerCase();
    var snap = snapshot || getSnapshot();
    if (
      snap &&
      snap.acoustic && snap.acoustic.level === "outdoor" &&
      snap.weather && snap.weather.isHeavyRain
    ) {
      // Heavy rain outdoors turns soil/grass/stone roads into wet puddles!
      return "water";
    }
    return base;
  }

  function getBodyWeatherInfo() {
    if (runtime.bodyStatus === "wet") {
      return {
        id: "wet",
        label: "ตัวเปียกฝน",
        advice: "หลบเข้าพื้นที่ใต้หลังคา เข้าบ้าน หรือใช้ร่มกันฝนเพื่อให้ร่างกายแห้งสบาย"
      };
    }
    if (runtime.bodyStatus === "sun_fatigue") {
      return {
        id: "sun_fatigue",
        label: "เหนื่อยแดด",
        advice: "พักในที่ร่มใต้หลังคา เข้าบ้าน ดื่มน้ำสะอาด หรือกางร่มเพื่อฟื้นความสดชื่น"
      };
    }
    return {
      id: "normal",
      label: "ร่างกายปกติ",
      advice: ""
    };
  }

  function recoverBodyWeatherStatus(reason) {
    if (runtime.bodyStatus === "normal") {
      runtime.wetExposureSteps = 0;
      runtime.sunExposureSteps = 0;
      return { changed: false, status: "normal", message: "" };
    }
    var prev = runtime.bodyStatus;
    runtime.bodyStatus = "normal";
    runtime.wetExposureSteps = 0;
    runtime.sunExposureSteps = 0;
    var msg = "";
    if (reason === "water") {
      msg = prev === "sun_fatigue"
        ? "ดื่มน้ำเย็นชื่นใจ อาการเหนื่อยแดดหายเป็นปลิดทิ้งแล้ว"
        : "ดื่มน้ำและเช็ดตัว ร่างกายกลับมาสดชื่นปกติแล้ว";
    } else if (reason === "umbrella") {
      msg = "กางร่มป้องกันแดดและฝน ร่างกายกลับมาสบายตัวปกติแล้ว";
    } else {
      msg = prev === "wet"
        ? "เข้ามาหลบในที่ร่มแล้ว ตัวเริ่มแห้งและหายจากอาการตัวเปียกฝน"
        : "เข้ามาพักในที่ร่มเย็นสบาย หายจากอาการเหนื่อยแดดแล้ว";
    }
    return { changed: true, prev: prev, status: "normal", message: msg };
  }

  function onWalkStep(opts) {
    var snap = getSnapshot(opts);
    if (snap.acoustic.level !== "outdoor") {
      var rec = recoverBodyWeatherStatus("shelter");
      if (rec.changed) announcePolite(rec.message);
      return rec;
    }

    var hasUmbrella = Boolean(opts && opts.hasUmbrella);
    if (snap.weather.isRain && !hasUmbrella) {
      runtime.wetExposureSteps += (snap.weather.isHeavyRain ? 2 : 1);
      runtime.sunExposureSteps = Math.max(0, runtime.sunExposureSteps - 1);
      if (runtime.wetExposureSteps >= 4 && runtime.bodyStatus !== "wet") {
        runtime.bodyStatus = "wet";
        var wetMsg = "เดินตากฝนกลางแจ้งนานเกินไป ตอนนี้คุณเริ่มตัวเปียกฝน แนะนำให้หลบใต้หลังคา เข้าบ้าน หรือใช้ร่ม";
        announcePolite(wetMsg);
        return { changed: true, status: "wet", message: wetMsg };
      }
    } else if (snap.sun.isDaylight && snap.tempC >= 36 && !snap.weather.isRain && !hasUmbrella) {
      runtime.sunExposureSteps += 1;
      runtime.wetExposureSteps = Math.max(0, runtime.wetExposureSteps - 1);
      if (runtime.sunExposureSteps >= 5 && runtime.bodyStatus !== "sun_fatigue") {
        runtime.bodyStatus = "sun_fatigue";
        var sunMsg = "แดดฤดูร้อนแรงมาก (" + snap.tempC + " องศาเซลเซียส) คุณเริ่มมีอาการเหนื่อยแดด แนะนำให้พักใต้หลังคา ดื่มน้ำสะอาด หรือกางร่ม";
        announcePolite(sunMsg);
        return { changed: true, status: "sun_fatigue", message: sunMsg };
      }
    } else {
      runtime.wetExposureSteps = Math.max(0, runtime.wetExposureSteps - 1);
      runtime.sunExposureSteps = Math.max(0, runtime.sunExposureSteps - 1);
    }
    return { changed: false, status: runtime.bodyStatus, message: "" };
  }

  // ===== 9. THAI FACILITY OPENING HOURS & LIVING NPC ROUTINES =====
  function getFacilityStatus(facilityId, snapshot) {
    var snap = snapshot || getSnapshot();
    var f = String(facilityId || snap.roomId || "square").toLowerCase();
    var mins = snap.gameTime.totalMinutes;
    var eraId = String(snap.eraId || "sukhothai").toLowerCase();
    var isModern = (eraId.indexOf("modern") === 0);

    var marketMorningBusy = (mins >= 5 * 60 + 30 && mins <= 10 * 60 + 30);
    var marketOpen = (mins >= 5 * 60 + 30 && mins <= 19 * 60);
    var bankOpen = (mins >= 8 * 60 + 30 && mins <= 16 * 60 + 30);
    var templeMorningBusy = (mins >= 5 * 60 + 30 && mins <= 11 * 60);
    var templeEveningCalm = (mins >= 17 * 60 && mins < 21 * 60);
    var isLateNight = (mins >= 21 * 60 || mins < 5 * 60);

    if (f === "bank" || f === "treasury" || f === "library" || f === "office") {
      if (bankOpen) {
        return {
          facilityId: f,
          open: true,
          hoursText: "08:30–16:30 น.",
          atmAvailable: isModern,
          statusLabel: "เปิดทำการ",
          message: "ธนาคาร พระคลังหลวง และหอสมุดกำลังเปิดทำการตามปกติ (เวลาทำการ 08:30–16:30 น.)"
        };
      }
      return {
        facilityId: f,
        open: false,
        hoursText: "08:30–16:30 น.",
        atmAvailable: isModern,
        statusLabel: "ปิดทำการ",
        message: isModern
          ? "ธนาคารปิดทำการแล้ว (เปิดทำการ 08:30–16:30 น.) แนะนำให้ใช้บริการตู้ ATM อัตโนมัติได้ตลอด 24 ชั่วโมง"
          : "ธนาคาร พระคลังหลวง และหอสมุดปิดทำการแล้วในเวลานี้ (เปิดทำการ 08:30–16:30 น.) กรุณากลับมาใหม่ในเวลาราชการ"
      };
    }

    if (f === "market") {
      if (marketMorningBusy) {
        return {
          facilityId: "market",
          open: true,
          bustling: true,
          hoursText: "ตลาดเช้าคึกคัก 05:30–10:30 น.",
          statusLabel: "ตลาดเช้าคึกคัก",
          message: "ตลาดเช้าและตลาดน้ำกำลังคึกคักเต็มที่ (05:30–10:30 น.) พ่อค้าแม่ค้านำของสดและสินค้ามาวางขายครบครัน"
        };
      }
      if (marketOpen) {
        return {
          facilityId: "market",
          open: true,
          bustling: false,
          hoursText: "05:30–19:00 น.",
          statusLabel: "เปิดค้าขาย",
          message: "ตลาดเปิดทำการตามปกติ ร้านค้าและพ่อค้าพร้อมให้บริการ"
        };
      }
      return {
        facilityId: "market",
        open: false,
        bustling: false,
        hoursText: "05:30–19:00 น.",
        statusLabel: "ตลาดวายยามค่ำ",
        message: "ตลาดปิดร้านเป็นส่วนใหญ่ในยามค่ำ เหลือเพียงร้านคบไฟไม่กี่ร้าน ตลาดเช้าจะคึกคักอีกครั้งเวลา 05:30 น."
      };
    }

    if (f === "temple") {
      if (templeMorningBusy) {
        return {
          facilityId: "temple",
          open: true,
          bustling: true,
          hoursText: "ตักบาตรและทำบุญ 05:30–11:00 น.",
          statusLabel: snap.lunar.isWanPhra ? "วันพระคึกคักเป็นพิเศษ" : "ทำบุญช่วงเช้าคึกคัก",
          message: snap.lunar.isWanPhra
            ? "ศาลาวัดคึกคักมากในเช้าวันพระ ชาวบ้านมาทำบุญตักบาตรและฟังธรรม (ได้โบนัสความรู้ +25 XP)"
            : "วัดคึกคักในยามเช้า ชาวบ้านมาตักบาตร ฟังเทศน์ และสนทนาธรรม"
        };
      }
      if (templeEveningCalm) {
        return {
          facilityId: "temple",
          open: true,
          bustling: false,
          hoursText: "ทำวัตรเย็น 17:00–20:59 น.",
          statusLabel: "สงบเงียบยามเย็น",
          message: "บรรยากาศภายในวัดสงบเย็นในยามเย็น เสียงสวดมนต์ทำวัตรเย็นดังแผ่วเบา"
        };
      }
      return {
        facilityId: "temple",
        open: true,
        bustling: false,
        hoursText: "เปิดตลอดวัน",
        statusLabel: isLateNight ? "เงียบสงัดยามดึก" : "สงบเงียบ",
        message: isLateNight
          ? "ลานวัดเงียบสงัดยามค่ำคืน เหมาะแก่การพักผ่อนสงบใจ"
          : "ศาลาวัดสงบเงียบ สามารถเข้ามาพักฟื้นพลังงานและศึกษากับปราชญ์ได้"
      };
    }

    if (f === "wilds" || f === "ruins") {
      return {
        facilityId: f,
        open: true,
        isLateNight: isLateNight,
        dangerMultiplier: isLateNight ? 1.35 : 1.0,
        statusLabel: isLateNight ? "เขตนอกเมืองยามดึก (ท้าทายสูงขึ้น)" : "เขตสำรวจนอกเมือง",
        message: isLateNight
          ? "เลยเวลา 21:00 น. แล้ว เขตนอกเมืองและโบราณสถานมืดและมีความท้าทายสูงขึ้น (สัตว์ป่าและภัยคุกคามดุร้ายขึ้น +35%) โปรดเตรียมเสบียงและคบไฟให้พร้อม"
          : "เขตนอกเมืองมองเห็นชัดเจน เหมาะแก่การเดินสำรวจ เก็บสมุนไพร และหาโบราณวัตถุ"
      };
    }

    // Default city square / general routine
    var routineDesc = "";
    if (marketMorningBusy) routineDesc = "ช่วงเช้าตลาดและวัดคึกคัก ชาวบ้านเริ่มออกมาสัญจรทำมาหากิน";
    else if (bankOpen) routineDesc = "เวลากลางวัน ธนาคาร พระคลังหลวง หอสมุด และร้านค้าเปิดให้บริการครบถ้วน";
    else if (isLateNight) routineDesc = "หลัง 21:00 น. บ้านเมืองเริ่มเงียบสงบ ชาวบ้านกลับเข้าเรือน ขณะที่เขตนอกเมืองมีความท้าทายมากขึ้น";
    else routineDesc = "ช่วงเย็นชาวบ้านเริ่มทยอยกลับเรือน บรรยากาศริมน้ำและลานเมืองผ่อนคลาย";

    return {
      facilityId: f,
      open: true,
      isLateNight: isLateNight,
      dangerMultiplier: isLateNight ? 1.35 : 1.0,
      statusLabel: isLateNight ? "เมืองเงียบสงบยามดึก" : "เมืองคึกคักปกติ",
      message: routineDesc
    };
  }

  // ===== LIVE STATE CONTEXT HELPER =====
  function getCurrentContext(overrides) {
    var ctx = {
      eraId: "sukhothai",
      eraName: "ยุคสุโขทัย",
      cityId: "skt_capital",
      cityName: "กรุงสุโขทัย",
      roomId: "square",
      districtId: "square",
      indoorRoom: null,
      inHouse: false
    };
    try {
      if (typeof window !== "undefined") {
        if (window.ThaiHistoryWorldState && typeof window.ThaiHistoryWorldState.get === "function") {
          var ws = window.ThaiHistoryWorldState.get();
          if (ws) {
            if (ws.eraId) ctx.eraId = ws.eraId;
            if (ws.eraName) ctx.eraName = ws.eraName;
            if (ws.cityId) ctx.cityId = ws.cityId;
            if (ws.cityName) ctx.cityName = ws.cityName;
            if (ws.roomId) ctx.roomId = ws.roomId;
          }
        }
        if (window.ThaiHistoryLivingWorld && typeof window.ThaiHistoryLivingWorld.getState === "function") {
          var lws = window.ThaiHistoryLivingWorld.getState();
          if (lws) {
            if (lws.eraId) ctx.eraId = lws.eraId;
            if (lws.cityId) ctx.cityId = lws.cityId;
            if (lws.districtId) ctx.districtId = lws.districtId;
            if (lws.indoorRoom) {
              ctx.indoorRoom = lws.indoorRoom;
              ctx.roomId = lws.indoorRoom;
            }
          }
        }
        if (window.ThaiHistoryLivingSurvival && typeof window.ThaiHistoryLivingSurvival.getState === "function") {
          var sv = window.ThaiHistoryLivingSurvival.getState();
          if (sv && sv.house && sv.house.inside) {
            ctx.inHouse = true;
          }
        }
      }
    } catch (_) {}

    if (overrides && typeof overrides === "object") {
      var keys = Object.keys(overrides);
      for (var i = 0; i < keys.length; i++) {
        if (typeof overrides[keys[i]] !== "undefined") {
          ctx[keys[i]] = overrides[keys[i]];
        }
      }
    }
    return ctx;
  }

  // ===== MASTER SNAPSHOT GENERATOR (PURE & DETERMINISTIC FOR TESTS AND UI) =====
  function getSnapshot(opts) {
    var nowMs = (opts && typeof opts.nowMs === "number") ? opts.nowMs : Date.now();
    var ctx = getCurrentContext(opts);
    var realTime = getRealThailandTime(nowMs);
    var gameTime = getInGameTime(nowMs);
    var sun = getSunCycle(gameTime.month, gameTime.totalMinutes);
    var eraTime = formatEraDisplayTime(ctx.eraId, gameTime.hour, gameTime.minute, sun.periodLabel);
    var season = getThaiSeason(gameTime.month, gameTime.day);
    var region = resolveRegionProfile(ctx.eraId, ctx.cityId);
    var weather = resolveWeather(gameTime, season, region, sun);
    var tempC = computeRegionalTempC(region, season, gameTime, weather);
    var lunar = getLunarInfo(gameTime.totalGameDays, gameTime.month);
    var festival = getMonthlyFestival(gameTime.month, lunar);
    var acoustic = resolveAcousticSpace(ctx);
    var bodyWeather = getBodyWeatherInfo();

    var snap = {
      version: VERSION,
      nowMs: nowMs,
      eraId: ctx.eraId,
      eraName: ctx.eraName,
      cityId: ctx.cityId,
      cityName: ctx.cityName,
      roomId: ctx.indoorRoom || ctx.roomId || ctx.districtId || "square",
      inHouse: ctx.inHouse,
      realTime: realTime,
      gameTime: gameTime,
      eraTime: eraTime,
      sun: sun,
      season: season,
      region: region,
      weather: weather,
      tempC: tempC,
      lunar: lunar,
      festival: festival,
      acoustic: acoustic,
      bodyWeather: bodyWeather,
      isLateNight: (gameTime.totalMinutes >= 21 * 60 || gameTime.totalMinutes < 5 * 60)
    };
    snap.facility = getFacilityStatus(snap.roomId, snap);
    return snap;
  }

  // ===== ACCESSIBLE REPORT & SCREEN READER ANNOUNCEMENTS =====
  function announcePolite(text) {
    if (!text) return;
    try {
      if (typeof window !== "undefined") {
        if (typeof window.thAnnounce === "function") {
          window.thAnnounce(text, "polite");
          return;
        }
        if (typeof document !== "undefined") {
          var live = document.getElementById("sr-live") || document.getElementById("th-live-polite");
          if (live) {
            live.textContent = "";
            setTimeout(function () { if (live) live.textContent = text; }, 30);
          }
        }
      }
    } catch (_) {}
  }

  function formatAccessibleReport(snap) {
    var s = snap || getSnapshot();
    var parts = [
      "เวลาในเกม " + s.eraTime.displayText + " (" + s.sun.periodLabel + ")",
      "วัน" + s.gameTime.dateText + " " + s.lunar.fullLabel,
      s.season.name + " (" + s.season.classicalName + ")",
      "อุณหภูมิ " + s.tempC + " องศาเซลเซียส สภาพอากาศ" + s.weather.label,
      "สภาพพื้นที่เสียง: " + s.acoustic.shortLabel,
      "เวลาประเทศไทยจริง " + s.realTime.timeText + " น. " + s.realTime.dateText,
      "ดวงอาทิตย์ขึ้น " + s.sun.sunriseText + " น. ตก " + s.sun.sunsetText + " น."
    ];
    if (s.festival) {
      parts.push("เทศกาลเดือนนี้: " + s.festival.name);
    }
    if (s.lunar.isWanPhra) {
      parts.push(s.lunar.wanPhraNote);
    }
    if (s.weather.atmosphereText) {
      parts.push(s.weather.atmosphereText);
    }
    if (s.bodyWeather && s.bodyWeather.id !== "normal") {
      parts.push("สภาพร่างกาย: " + s.bodyWeather.label + " — " + s.bodyWeather.advice);
    }
    if (s.facility && s.facility.message) {
      parts.push("สถานะสถานที่: " + s.facility.message);
    }
    return parts.join(" | ");
  }

  function announceFullReport(opts) {
    var snap = getSnapshot(opts);
    var report = formatAccessibleReport(snap);
    announcePolite(report);
    syncAudioWithSnapshot(snap);
    renderEnvironmentPanels(snap);
    return { ok: true, snapshot: snap, message: report };
  }

  // ===== AUDIO & ACOUSTICS SYNCHRONIZATION =====
  function syncAudioWithSnapshot(snap) {
    try {
      var s = snap || getSnapshot();
      var ra = (typeof window !== "undefined") ? (window.THRealAudio || window.ThaiHistoryRealAudio) : null;
      if (!ra) return false;
      if (typeof ra.setAcousticSpace === "function") {
        ra.setAcousticSpace(s.acoustic.level, {
          lowpassHz: s.acoustic.lowpassHz,
          exteriorGain: s.acoustic.exteriorGain,
          windGain: s.acoustic.windGain
        });
      }
      if (typeof ra.syncLivingWorldAudio === "function") {
        ra.syncLivingWorldAudio(s);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function onLocationChange(opts) {
    var snap = getSnapshot(opts);
    syncAudioWithSnapshot(snap);
    renderEnvironmentPanels(snap);

    var lvl = snap.acoustic.level;
    var announced = "";
    if (runtime.lastAcousticLevel && runtime.lastAcousticLevel !== lvl) {
      announced = snap.acoustic.enterAnnouncement;
      if (lvl === "indoor_sealed" && (snap.roomId === "bank" || snap.roomId === "treasury")) {
        announced = "เข้าสู่ภายในอาคารธนาคารและพระคลังหลวง เสียงฝนและลมภายนอกเงียบสงบลงอย่างชัดเจน";
      }
      announcePolite(announced);
    }
    runtime.lastAcousticLevel = lvl;

    // Entering sheltered structure automatically recovers wet / sun_fatigue!
    if (lvl !== "outdoor" && runtime.bodyStatus !== "normal") {
      var rec = recoverBodyWeatherStatus("shelter");
      if (rec.changed) announcePolite(rec.message);
    }
    return { ok: true, acoustic: snap.acoustic, announcement: announced, snapshot: snap };
  }

  // ===== PERIODIC TICK: MIDNIGHT ROLLOVER, SUNRISE/SUNSET, CHIMES, THUNDER, UI REFRESH =====
  function tick(nowMs, opts) {
    var snap = getSnapshot(Object.assign({}, opts || {}, { nowMs: typeof nowMs === "number" ? nowMs : Date.now() }));
    var events = [];
    var ra = (typeof window !== "undefined") ? (window.THRealAudio || window.ThaiHistoryRealAudio) : null;

    // 1. In-Game Midnight Rollover (00:00)
    if (runtime.lastGameDayKey && runtime.lastGameDayKey !== snap.gameTime.dayKey) {
      var newDayMsg = "เข้าสู่วันใหม่ในเกม: " + snap.gameTime.dateText + " " + snap.lunar.fullLabel + " (" + snap.season.name + " " + snap.season.classicalName + ")";
      events.push({ type: "game_midnight", message: newDayMsg });
      if (settings.autoTimeAnnounce) announcePolite(newDayMsg);
    }
    runtime.lastGameDayKey = snap.gameTime.dayKey;

    // 2. Real Thailand (Asia/Bangkok) Midnight Rollover (00:00)
    if (runtime.lastRealDayKey && runtime.lastRealDayKey !== snap.realTime.dayKey) {
      var realDayMsg = "เข้าสู่วันใหม่ตามเวลาประเทศไทยจริง: " + snap.realTime.dateText;
      events.push({ type: "real_midnight", message: realDayMsg });
      if (settings.autoTimeAnnounce) announcePolite(realDayMsg);
    }
    runtime.lastRealDayKey = snap.realTime.dayKey;

    // 3. Astronomical Sunrise & Sunset Transitions
    if (runtime.lastDayPeriodId && runtime.lastDayPeriodId !== snap.sun.periodId) {
      if (snap.sun.periodId === "sunrise") {
        var srMsg = "ดวงอาทิตย์กำลังขึ้นเหนือขอบฟ้า (" + snap.sun.sunriseText + " น.) เข้าสู่ยามรุ่งอรุณของ" + snap.season.name;
        events.push({ type: "sunrise", message: srMsg });
        if (settings.autoTimeAnnounce) announcePolite(srMsg);
      } else if (snap.sun.periodId === "sunset") {
        var ssMsg = "ดวงอาทิตย์กำลังลับขอบฟ้า (" + snap.sun.sunsetText + " น.) เข้าสู่ยามเย็นและพลบค่ำ";
        events.push({ type: "sunset", message: ssMsg });
        if (settings.autoTimeAnnounce) announcePolite(ssMsg);
      } else if (snap.sun.periodId === "night" && runtime.lastDayPeriodId !== "pre_dawn") {
        var nMsg = "เข้าสู่ยามค่ำคืนแล้ว เสียงจิ้งหรีดและบรรยากาศกลางคืนเริ่มดังขึ้น";
        events.push({ type: "night_start", message: nMsg });
      }
    }
    runtime.lastDayPeriodId = snap.sun.periodId;

    // 4. Era-Aware Traditional Time Chimes (06:00, 12:00, 18:00, 00:00)
    if (snap.eraTime.isTraditional && snap.eraTime.chimeMarkHour >= 0 && snap.gameTime.minute <= 4) {
      var chimeKey = snap.gameTime.dayKey + "-" + snap.eraTime.chimeMarkHour;
      if (runtime.lastChimeMarkKey !== chimeKey) {
        runtime.lastChimeMarkKey = chimeKey;
        var chimeSound = (snap.eraTime.chimeMarkHour === 18 || snap.eraTime.chimeMarkHour === 0) ? "drum_hit" : "bell_temple";
        events.push({ type: "era_chime", hour: snap.eraTime.chimeMarkHour, sound: chimeSound });
        if (settings.eraTimeChimes && ra && typeof ra.playRealSfx === "function") {
          ra.playRealSfx(chimeSound, 0, 0.55);
        }
      }
    }

    // 5. Wan Phra Morning Temple Bell (06:00–07:30)
    if (snap.lunar.isWanPhra && snap.gameTime.hour >= 6 && snap.gameTime.hour <= 7) {
      var wpKey = snap.gameTime.dayKey + "-wp";
      if (runtime.lastWanPhraBellKey !== wpKey) {
        runtime.lastWanPhraBellKey = wpKey;
        events.push({ type: "wan_phra_bell", sound: "bell_temple" });
        if (settings.eraTimeChimes && ra && typeof ra.playRealSfx === "function") {
          ra.playRealSfx("bell_temple", 0, 0.6);
        }
      }
    }

    // 6. Occasional Real Thunder SFX during Thunderstorm (only outdoors/roofed, throttled >= 45s)
    if (snap.weather.id === "thunderstorm" && (snap.acoustic.level === "outdoor" || snap.acoustic.level === "roofed")) {
      if ((snap.nowMs - runtime.lastThunderTs) > 45000) {
        runtime.lastThunderTs = snap.nowMs;
        var thunderVol = snap.acoustic.level === "outdoor" ? 0.65 : 0.35;
        if (ra && typeof ra.playRealSfx === "function") {
          ra.playRealSfx("thunder", 0, thunderVol);
        }
      }
    }

    // 7. Sync ambient acoustics & UI panels
    syncAudioWithSnapshot(snap);
    renderEnvironmentPanels(snap);
    return { snapshot: snap, events: events };
  }

  // ===== VISIBLE HIGH-CONTRAST UI PANEL SYNC (SIGHTED + BLIND PARITY) =====
  function renderEnvironmentPanels(snap) {
    if (typeof document === "undefined") return;
    var s = snap || getSnapshot();

    // 1. Unified Town Screen panel (#town-world-env-panel inside #town-sec-a)
    var townPanel = document.getElementById("town-world-env-panel");
    if (townPanel) {
      var lineTime = document.getElementById("town-env-time-line");
      var lineWeather = document.getElementById("town-env-weather-line");
      var lineSpace = document.getElementById("town-env-space-line");
      if (lineTime) {
        lineTime.textContent = "เวลาในเกม: " + s.eraTime.displayText + " (" + s.sun.periodLabel + ") | " + s.gameTime.dateText + " " + s.lunar.fullLabel + " | เวลาไทยจริง: " + s.realTime.timeText + " น. (" + s.realTime.dateText + ")";
      }
      if (lineWeather) {
        var festTag = s.festival ? (" | เทศกาล: " + s.festival.name) : "";
        lineWeather.textContent = s.season.name + " (" + s.season.classicalName + ") | " + s.tempC + "°C | " + s.weather.label + " | อาทิตย์ขึ้น " + s.sun.sunriseText + " / ตก " + s.sun.sunsetText + festTag;
      }
      if (lineSpace) {
        var bodyTxt = s.bodyWeather.id !== "normal" ? (" | ร่างกาย: " + s.bodyWeather.label) : "";
        lineSpace.textContent = "พื้นที่เสียง: " + s.acoustic.shortLabel + " | สถานที่: " + s.facility.statusLabel + bodyTxt;
      }
    }

    // 2. Living World Modal compact HUD bar (#lw-world-env-bar)
    var lwBar = document.getElementById("lw-world-env-bar");
    if (lwBar) {
      var bodyNote = s.bodyWeather.id !== "normal" ? (" | [" + s.bodyWeather.label + "]") : "";
      lwBar.textContent = s.eraTime.displayText + " | " + s.gameTime.dateText + " " + s.lunar.phaseLabel + (s.lunar.isWanPhra ? " (วันพระ)" : "") + " | " + s.season.name + " " + s.tempC + "°C " + s.weather.label + " | " + s.acoustic.shortLabel + bodyNote + " | เวลาไทย " + s.realTime.timeText + " น.";
    }

    // 3. Sync Settings Buttons in #hub-sub-settings
    syncSettingsButtons();
    try {
      if (typeof window !== "undefined" && window.ThaiHistoryCultureHeritage && typeof window.ThaiHistoryCultureHeritage.renderTownCultureBanner === "function") {
        window.ThaiHistoryCultureHeritage.renderTownCultureBanner();
      }
    } catch (_) {}
  }

  function syncSettingsButtons() {
    if (typeof document === "undefined") return;
    var btnAnn = document.getElementById("btn-toggle-auto-time-announce");
    if (btnAnn) {
      btnAnn.setAttribute("aria-pressed", settings.autoTimeAnnounce ? "true" : "false");
      btnAnn.textContent = settings.autoTimeAnnounce
        ? "ประกาศเปลี่ยนวันและเวลาอัตโนมัติ: เปิดอยู่ (กดเพื่อปิด)"
        : "ประกาศเปลี่ยนวันและเวลาอัตโนมัติ: ปิดอยู่ (กดเพื่อเปิด)";
    }
    var btnChime = document.getElementById("btn-toggle-era-time-chimes");
    if (btnChime) {
      btnChime.setAttribute("aria-pressed", settings.eraTimeChimes ? "true" : "false");
      btnChime.textContent = settings.eraTimeChimes
        ? "เสียงระฆังและกลองบอกเวลายามโบราณ: เปิดอยู่ (กดเพื่อปิด)"
        : "เสียงระฆังและกลองบอกเวลายามโบราณ: ปิดอยู่ (กดเพื่อเปิด)";
    }
  }

  function setAutoTimeAnnounce(enabled) {
    settings.autoTimeAnnounce = !!enabled;
    saveSettings();
    syncSettingsButtons();
    announcePolite(settings.autoTimeAnnounce
      ? "เปิดการประกาศเปลี่ยนวันและช่วงเวลาอัตโนมัติแล้ว"
      : "ปิดการประกาศเปลี่ยนวันและช่วงเวลาอัตโนมัติแล้ว ยังสามารถกดปุ่ม T เพื่อฟังเวลาและอากาศได้ตลอดเวลา");
    return settings.autoTimeAnnounce;
  }

  function setEraTimeChimes(enabled) {
    settings.eraTimeChimes = !!enabled;
    saveSettings();
    syncSettingsButtons();
    announcePolite(settings.eraTimeChimes
      ? "เปิดเสียงระฆังและกลองบอกเวลายามโบราณแล้ว"
      : "ปิดเสียงระฆังและกลองบอกเวลายามโบราณแล้ว");
    return settings.eraTimeChimes;
  }

  function bindSettingsUi() {
    if (typeof document === "undefined") return;
    var btnAnn = document.getElementById("btn-toggle-auto-time-announce");
    if (btnAnn && !btnAnn.__thBound) {
      btnAnn.__thBound = true;
      btnAnn.addEventListener("click", function () { setAutoTimeAnnounce(!settings.autoTimeAnnounce); });
    }
    var btnChime = document.getElementById("btn-toggle-era-time-chimes");
    if (btnChime && !btnChime.__thBound) {
      btnChime.__thBound = true;
      btnChime.addEventListener("click", function () { setEraTimeChimes(!settings.eraTimeChimes); });
    }
    var btnTownTime = document.getElementById("btn-town-world-time");
    if (btnTownTime && !btnTownTime.__thBound) {
      btnTownTime.__thBound = true;
      btnTownTime.addEventListener("click", function () { announceFullReport(); });
    }
    syncSettingsButtons();
  }

  function startAutoLoop() {
    if (typeof window === "undefined" || runtime.timerId) return;
    // Initial state capture without firing false midnight rollover
    var initSnap = getSnapshot();
    runtime.lastGameDayKey = initSnap.gameTime.dayKey;
    runtime.lastRealDayKey = initSnap.realTime.dayKey;
    runtime.lastDayPeriodId = initSnap.sun.periodId;
    runtime.lastAcousticLevel = initSnap.acoustic.level;
    renderEnvironmentPanels(initSnap);
    bindSettingsUi();

    // Update smoothly every 10 seconds while visible (sleeps in background to save battery, catches up immediately on return)
    if (typeof setInterval === "function") {
      runtime.timerId = setInterval(function () {
        if (typeof document !== "undefined" && document.hidden) return;
        try { tick(); } catch (_) {}
      }, 10000);
    }
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) {
          try { tick(); } catch (_) {}
        }
      });
    }
  }

  function resetRuntimeForTest() {
    runtime.lastGameDayKey = "";
    runtime.lastRealDayKey = "";
    runtime.lastDayPeriodId = "";
    runtime.lastChimeMarkKey = "";
    runtime.lastWanPhraBellKey = "";
    runtime.lastAcousticLevel = "";
    runtime.lastThunderTs = 0;
    runtime.bodyStatus = "normal";
    runtime.wetExposureSteps = 0;
    runtime.sunExposureSteps = 0;
  }

  var api = {
    version: VERSION,
    IN_GAME_DAY_MS: IN_GAME_DAY_MS,
    IN_GAME_HOUR_MS: IN_GAME_HOUR_MS,
    THAI_SUN_TABLE: THAI_SUN_TABLE,
    ACOUSTIC_SPACES: ACOUSTIC_SPACES,
    REGION_PROFILES: REGION_PROFILES,
    WEATHERS: WEATHERS,
    getRealThailandTime: getRealThailandTime,
    getInGameTime: getInGameTime,
    getSunCycle: getSunCycle,
    isTraditionalTimeEra: isTraditionalTimeEra,
    formatTraditionalThaiTime: formatTraditionalThaiTime,
    formatEraDisplayTime: formatEraDisplayTime,
    getThaiSeason: getThaiSeason,
    resolveRegionProfile: resolveRegionProfile,
    resolveWeather: resolveWeather,
    computeRegionalTempC: computeRegionalTempC,
    getLunarInfo: getLunarInfo,
    getMonthlyFestival: getMonthlyFestival,
    resolveAcousticSpace: resolveAcousticSpace,
    resolveFootstepSurface: resolveFootstepSurface,
    getBodyWeatherInfo: getBodyWeatherInfo,
    recoverBodyWeatherStatus: recoverBodyWeatherStatus,
    onWalkStep: onWalkStep,
    getFacilityStatus: getFacilityStatus,
    getSnapshot: getSnapshot,
    formatAccessibleReport: formatAccessibleReport,
    announceFullReport: announceFullReport,
    onLocationChange: onLocationChange,
    syncAudioWithSnapshot: syncAudioWithSnapshot,
    renderEnvironmentPanels: renderEnvironmentPanels,
    tick: tick,
    getSettings: function () { return Object.assign({}, settings); },
    setAutoTimeAnnounce: setAutoTimeAnnounce,
    setEraTimeChimes: setEraTimeChimes,
    bindSettingsUi: bindSettingsUi,
    resetRuntimeForTest: resetRuntimeForTest
  };

  if (typeof window !== "undefined") {
    window.ThaiHistoryWorldTime = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startAutoLoop);
      } else {
        startAutoLoop();
      }
    }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
