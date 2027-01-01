/* THAI HISTORY - LIFE THROUGH TIME (v34.2.0 Visual Game Stage — Contemporary Thai 2D Layer)
 * Sighted-player 2D visual layer built strictly on Universal Design & WCAG 2.2 AA principles:
 *   1. Lightweight Vector SVG Architectural Backdrops across 4 Thai Historical Eras (Navy & Royal Gold)
 *      - Sukhothai (Lotus-bud Chedi, dawn light, laterite ramparts)
 *      - Ayutthaya (Wat Chaiwatthanaram Prang, river reflections, merchant junk ship)
 *      - Thonburi (Wichai Prasit Fortress, Chao Phraya waves, traditional Thai boats)
 *      - Rattanakosin to Present (Grand Palace golden spires & contemporary city skyline glow)
 *   2. High-DPI / Retina 2D Top-Down Living World Canvas synchronized live with game_living_world.js,
 *      game_vps_client.js, and game_rpg_core.js (real x/y coordinates, landmarks, NPCs, online players,
 *      monsters, World Boss, wall borders & gentle wall-bump glow).
 *   3. Graphical HUD Bars (HP green/amber/crimson, Hunger/Energy, EXP) & Combat/Learning Visual FX:
 *      - Floating damage numbers on attack (A / combat events)
 *      - Glowing red Boss Telegraph warning ring for G-key dodge timing
 *      - Golden celebration sparkles on correct exam answers, certificate unlocks, and New Year Blessing Bell
 *   4. 100% Blind-Safe & Motion-Safe:
 *      - Every decorative DOM container, SVG, canvas, HUD bar, and FX layer enforces aria-hidden="true" & tabindex="-1"
 *      - Zero extra live announcements, zero focus stealing, purely decorative presentation layer
 *      - Respects prefers-reduced-motion and /ud Reduce Motion 100% (disables flashing, pulsing, bouncing & shake)
 *      - Toggleable ON (default) / OFF from Universal Design Settings Center (/ud)
 */
(function initThaiHistoryVisualStage(global) {
  "use strict";

  var STAGE_VERSION = "34.2.1";

  var ERA_THEMES = {
    sukhothai: {
      key: "sukhothai",
      label: "สมัยสุโขทัย",
      subtitle: "เจดีย์ทรงพุ่มข้าวบิณฑ์ · แสงอรุณรุ่งและกำแพงศิลาแลง",
      artUrl: "./src/assets/images/era_sukhothai_1798786505575.jpg",
      skyTop: "#0b1a34",
      skyMid: "#1b3358",
      skyBottom: "#7c4a2d",
      gold: "#f5c451",
      goldSoft: "#fde68a",
      accent: "#d97706",
      groundBase: "#122136",
      roadColor: "#334763",
      waterColor: "#14496e",
      wallColor: "#9a6342",
      grassColor: "#193d34"
    },
    ayutthaya: {
      key: "ayutthaya",
      label: "สมัยกรุงศรีอยุธยา",
      subtitle: "ปรางค์วัดชัยวัฒนาราม · สายน้ำเจ้าพระยาและเรือสำเภา",
      artUrl: "./src/assets/images/era_ayutthaya_1798786505906.jpg",
      skyTop: "#09152b",
      skyMid: "#172d4f",
      skyBottom: "#4c3248",
      gold: "#eab308",
      goldSoft: "#fef08a",
      accent: "#c2410c",
      groundBase: "#112034",
      roadColor: "#314560",
      waterColor: "#114c78",
      wallColor: "#8c4a3d",
      grassColor: "#163d38"
    },
    thonburi: {
      key: "thonburi",
      label: "สมัยกรุงธนบุรี",
      subtitle: "ป้อมวิไชยประสิทธิ์ · สายน้ำเจ้าพระยาและเรือโบราณ",
      artUrl: "./src/assets/images/era_thonburi_1798786505358.jpg",
      skyTop: "#081427",
      skyMid: "#14304d",
      skyBottom: "#2a4966",
      gold: "#f2c14e",
      goldSoft: "#fde68a",
      accent: "#0284c7",
      groundBase: "#0f2035",
      roadColor: "#2d4460",
      waterColor: "#0e4d7a",
      wallColor: "#94a3b8",
      grassColor: "#143d38"
    },
    rattanakosin: {
      key: "rattanakosin",
      label: "สมัยรัตนโกสินทร์ถึงยุคปัจจุบัน",
      subtitle: "ยอดปราสาทพระบรมมหาราชวัง · แสงเมืองร่วมสมัย",
      artUrl: "./src/assets/images/era_rattanakosin_1798786506742.jpg",
      skyTop: "#071124",
      skyMid: "#13294b",
      skyBottom: "#263f6b",
      gold: "#f7c948",
      goldSoft: "#fef3c7",
      accent: "#38bdf8",
      groundBase: "#101e35",
      roadColor: "#2f4768",
      waterColor: "#0e4a75",
      wallColor: "#cbd5e1",
      grassColor: "#153d39"
    }
  };

  var LANDMARK_STYLE = {
    square:   { short: "ลานเมือง",  icon: "★", color: "#f5c451" },
    market:   { short: "ตลาด",     icon: "◈", color: "#fb923c" },
    river:    { short: "ท่าน้ำ",    icon: "≈", color: "#38bdf8" },
    workshop: { short: "โรงช่าง",   icon: "⚒", color: "#facc15" },
    temple:   { short: "วัด",      icon: "▲", color: "#fde047" },
    stable:   { short: "สถานี",    icon: "◆", color: "#a78bfa" },
    wilds:    { short: "ทุ่งชานเมือง", icon: "♣", color: "#4ade80" },
    ruins:    { short: "โบราณสถาน", icon: "▣", color: "#f472b6" },
    bank:     { short: "หอสมุด",   icon: "❖", color: "#60a5fa" }
  };

  var stageState = {
    enabled: true,
    reducedMotion: false,
    eraGroup: "sukhothai",
    lastEraRendered: "",
    lastFacing: "north",
    visualX: null,
    visualY: null,
    targetX: 70,
    targetY: 70,
    wallFlash: null,          // { dir: "north"|"south"|"west"|"east", until: ms }
    bossTelegraph: null,      // { dir, endsAt, message }
    floatingTexts: [],        // [{ text, color, xNorm, yNorm, bornAt, duration, isCrit }]
    sparkles: [],             // [{ x, y, vx, vy, size, color, bornAt, duration }]
    tapRipples: [],           // [{ x, y, bornAt, duration }]
    chatBubbles: [],          // [{ uid, name, text, bornAt, until }]
    celebrationBanner: null,  // { label, kind, until }
    rafId: null,
    pollTimer: null,
    vpsSubscribed: false,
    canvasPointerBound: false,
    mounted: false,
    lastHudKey: ""
  };

  function resolveEraGroup(eraId) {
    var raw = String(eraId || "sukhothai").toLowerCase();
    if (raw.indexOf("sukhothai") === 0) return "sukhothai";
    if (raw.indexOf("ayutthaya") === 0) return "ayutthaya";
    if (raw.indexOf("thonburi") === 0) return "thonburi";
    if (raw.indexOf("rattanakosin") === 0 || raw.indexOf("modern") === 0) return "rattanakosin";
    return "sukhothai";
  }

  function isReducedMotionActive() {
    try {
      if (global.ThaiHistoryUD && typeof global.ThaiHistoryUD.getPrefs === "function") {
        var p = global.ThaiHistoryUD.getPrefs();
        if (p && p.reduceMotion) return true;
      }
      if (global.TH_A11Y_PREFS && typeof global.TH_A11Y_PREFS.isReduceMotion === "function" && global.TH_A11Y_PREFS.isReduceMotion()) {
        return true;
      }
      if (typeof document !== "undefined" && document.body && document.body.classList.contains("reduce-motion")) {
        return true;
      }
      if (typeof global.matchMedia === "function" && global.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function isVisualStageEnabled() {
    try {
      if (global.ThaiHistoryUD && typeof global.ThaiHistoryUD.getPrefs === "function") {
        var p = global.ThaiHistoryUD.getPrefs();
        if (p && typeof p.visualStage === "boolean") return p.visualStage;
      }
      if (typeof document !== "undefined" && document.documentElement) {
        if (document.documentElement.getAttribute("data-ud-visual-stage") === "off") return false;
      }
    } catch (_) {}
    return stageState.enabled !== false;
  }

  function buildEraSvgMarkup(eraGroupKey, compact) {
    var t = ERA_THEMES[eraGroupKey] || ERA_THEMES.sukhothai;
    var uid = (compact ? "st_" : "tw_") + t.key;
    var h = compact ? 112 : 124;
    var motif = "";

    if (t.key === "sukhothai") {
      // Sukhothai: Lotus-bud Chedi (พุ่มข้าวบิณฑ์), warm dawn sun, laterite ramparts
      motif =
        '<circle cx="480" cy="46" r="24" fill="url(#' + uid + '_sun)" opacity="0.88" />' +
        '<path d="M0 98 L0 76 L62 76 L62 84 L92 84 L92 76 L158 76 L158 84 L188 84 L188 76 L248 76 L248 98 Z" fill="#2c1d18" opacity="0.82" />' +
        '<path d="M368 98 L368 78 L420 78 L420 85 L448 85 L448 78 L520 78 L520 85 L550 85 L550 78 L600 78 L600 98 Z" fill="#2c1d18" opacity="0.82" />' +
        // Central Lotus-bud Chedi (เจดีย์ทรงพุ่มข้าวบิณฑ์)
        '<g fill="' + t.gold + '">' +
          '<rect x="262" y="88" width="76" height="10" rx="1" fill="#1d2d44" stroke="' + t.gold + '" stroke-width="1" />' +
          '<rect x="272" y="76" width="56" height="12" rx="1" fill="#223654" stroke="' + t.gold + '" stroke-width="1" />' +
          '<rect x="282" y="62" width="36" height="14" rx="1" fill="#273e61" stroke="' + t.gold + '" stroke-width="1" />' +
          '<path d="M300 18 C307 30 315 44 313 55 C311 60 306 62 300 62 C294 62 289 60 287 55 C285 44 293 30 300 18 Z" />' +
          '<line x1="300" y1="8" x2="300" y2="20" stroke="' + t.goldSoft + '" stroke-width="2" />' +
          // Flanking minor stupas
          '<path d="M236 52 C240 60 244 68 242 74 L230 74 C228 68 232 60 236 52 Z" opacity="0.78" />' +
          '<path d="M364 52 C368 60 372 68 370 74 L358 74 C356 68 360 60 364 52 Z" opacity="0.78" />' +
        '</g>' +
        '<rect x="0" y="96" width="600" height="28" fill="#1b1414" opacity="0.9" />' +
        '<line x1="0" y1="96" x2="600" y2="96" stroke="' + t.gold + '" stroke-width="1.2" opacity="0.55" />';
    } else if (t.key === "ayutthaya") {
      // Ayutthaya: Wat Chaiwatthanaram Prang + flanking prangs + river + merchant junk ship (เรือสำเภา)
      motif =
        '<circle cx="115" cy="36" r="18" fill="url(#' + uid + '_sun)" opacity="0.78" />' +
        '<g fill="' + t.gold + '">' +
          // Main Khmer-Thai Prang (ปรางค์วัดชัยวัฒนาราม)
          '<path d="M286 84 L292 40 C295 24 305 24 308 40 L314 84 Z" />' +
          '<rect x="278" y="80" width="44" height="8" fill="#1a2c47" stroke="' + t.gold + '" stroke-width="1" />' +
          '<line x1="300" y1="12" x2="300" y2="26" stroke="' + t.goldSoft + '" stroke-width="2" />' +
          // Flanking prangs
          '<path d="M242 84 L247 52 C249 41 257 41 259 52 L264 84 Z" opacity="0.82" />' +
          '<path d="M336 84 L341 52 C343 41 351 41 353 52 L358 84 Z" opacity="0.82" />' +
          '<path d="M206 86 L210 62 C212 54 218 54 220 62 L224 86 Z" opacity="0.62" />' +
          '<path d="M376 86 L380 62 C382 54 388 54 390 62 L394 86 Z" opacity="0.62" />' +
        '</g>' +
        // Chao Phraya river surface & shimmering reflection
        '<rect x="0" y="86" width="600" height="38" fill="#0d2a47" opacity="0.92" />' +
        '<path d="M240 94 Q300 98 360 94 M255 103 Q300 106 345 103 M270 111 Q300 113 330 111" stroke="' + t.gold + '" stroke-width="1.4" fill="none" opacity="0.45" />' +
        // Merchant Junk Ship (เรือสำเภา)
        '<g transform="translate(458,64)">' +
          '<path d="M4 26 L56 26 L48 35 L10 35 Z" fill="#3a2318" stroke="' + t.gold + '" stroke-width="1" />' +
          '<line x1="24" y1="2" x2="24" y2="26" stroke="' + t.goldSoft + '" stroke-width="1.4" />' +
          '<path d="M25 5 L45 11 L42 23 L25 22 Z" fill="' + t.goldSoft + '" opacity="0.82" />' +
          '<line x1="38" y1="8" x2="38" y2="26" stroke="' + t.goldSoft + '" stroke-width="1.2" />' +
          '<path d="M39 10 L52 14 L50 23 L39 22 Z" fill="' + t.gold + '" opacity="0.72" />' +
        '</g>';
    } else if (t.key === "thonburi") {
      // Thonburi: Wichai Prasit Fortress (ป้อมวิไชยประสิทธิ์) + Chao Phraya River + traditional boats
      motif =
        '<circle cx="485" cy="34" r="16" fill="url(#' + uid + '_sun)" opacity="0.78" />' +
        // Fortress white-gold crenellated bastions
        '<g>' +
          '<path d="M180 86 L180 56 L194 56 L194 64 L208 64 L208 56 L224 56 L224 64 L238 64 L238 56 L254 56 L254 64 L268 64 L268 56 L284 56 L284 86 Z" fill="#1e3554" stroke="' + t.gold + '" stroke-width="1.2" />' +
          '<rect x="284" y="44" width="44" height="42" fill="#243f63" stroke="' + t.gold + '" stroke-width="1.3" />' +
          '<path d="M294 86 L294 68 A12 12 0 0 1 318 68 L318 86 Z" fill="#09152b" stroke="' + t.goldSoft + '" stroke-width="1" />' +
          '<path d="M280 44 L306 28 L332 44 Z" fill="' + t.gold + '" />' +
          '<path d="M328 86 L328 56 L344 56 L344 64 L358 64 L358 56 L374 56 L374 64 L388 64 L388 56 L406 56 L406 86 Z" fill="#1e3554" stroke="' + t.gold + '" stroke-width="1.2" />' +
          // Flag pole
          '<line x1="306" y1="14" x2="306" y2="28" stroke="' + t.goldSoft + '" stroke-width="1.6" />' +
          '<path d="M306 14 L322 18 L306 22 Z" fill="#dc2626" />' +
        '</g>' +
        // Chao Phraya river waves & traditional Thai boats (เรือโบราณ)
        '<rect x="0" y="86" width="600" height="38" fill="#0c2c4a" opacity="0.95" />' +
        '<path d="M18 98 Q48 93 78 98 T138 98 T198 98" stroke="#38bdf8" stroke-width="1.2" fill="none" opacity="0.45" />' +
        '<path d="M380 105 Q412 100 444 105 T508 105 T572 105" stroke="' + t.gold + '" stroke-width="1.2" fill="none" opacity="0.45" />' +
        '<g transform="translate(88,82)">' +
          '<path d="M0 10 Q32 22 72 8 Q54 16 14 16 Z" fill="' + t.gold + '" />' +
          '<path d="M24 10 Q36 3 48 10 Z" fill="#1e293b" stroke="' + t.goldSoft + '" stroke-width="0.9" />' +
        '</g>' +
        '<g transform="translate(442,88)">' +
          '<path d="M0 8 Q26 17 58 6 Q44 13 12 13 Z" fill="' + t.goldSoft + '" opacity="0.86" />' +
        '</g>';
    } else {
      // Rattanakosin to Present: Grand Palace golden tiered spires + contemporary Bangkok skyline glow
      motif =
        // Contemporary skyline silhouette softly behind Grand Palace
        '<g fill="#102542" opacity="0.85">' +
          '<rect x="26" y="42" width="24" height="50" />' +
          '<rect x="56" y="28" width="20" height="64" />' +
          '<rect x="82" y="50" width="26" height="42" />' +
          '<rect x="492" y="34" width="22" height="58" />' +
          '<rect x="520" y="22" width="26" height="70" />' +
          '<rect x="552" y="44" width="24" height="48" />' +
        '</g>' +
        // Subtle warm city window dots
        '<g fill="' + t.goldSoft + '" opacity="0.55">' +
          '<rect x="61" y="36" width="3" height="3" /><rect x="68" y="36" width="3" height="3" />' +
          '<rect x="61" y="45" width="3" height="3" /><rect x="68" y="54" width="3" height="3" />' +
          '<rect x="526" y="30" width="3" height="3" /><rect x="534" y="30" width="3" height="3" />' +
          '<rect x="526" y="40" width="3" height="3" /><rect x="534" y="48" width="3" height="3" />' +
        '</g>' +
        // Grand Palace golden multi-tiered roof & mondop spire (ยอดปราสาทพระบรมมหาราชวัง)
        '<g>' +
          '<rect x="210" y="68" width="180" height="24" fill="#172c4d" stroke="' + t.gold + '" stroke-width="1.2" />' +
          '<path d="M196 68 L230 50 L370 50 L404 68 Z" fill="#1d3861" stroke="' + t.gold + '" stroke-width="1.3" />' +
          '<path d="M236 52 L262 38 L338 38 L364 52 Z" fill="#234373" stroke="' + t.gold + '" stroke-width="1.2" />' +
          // Central Prasat golden spire
          '<path d="M291 38 L300 8 L309 38 Z" fill="' + t.gold + '" />' +
          '<path d="M250 42 L256 22 L262 42 Z" fill="' + t.goldSoft + '" opacity="0.88" />' +
          '<path d="M338 42 L344 22 L350 42 Z" fill="' + t.goldSoft + '" opacity="0.88" />' +
          // Palace white-gold wall
          '<rect x="148" y="84" width="304" height="8" fill="#e2e8f0" opacity="0.85" />' +
        '</g>' +
        '<rect x="0" y="92" width="600" height="32" fill="#0b1f3b" opacity="0.94" />' +
        '<line x1="0" y1="92" x2="600" y2="92" stroke="' + t.gold + '" stroke-width="1.4" opacity="0.6" />';
    }

    return (
      '<svg class="th-visual-era-svg" viewBox="0 0 600 ' + h + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" tabindex="-1" focusable="false">' +
        '<defs>' +
          '<linearGradient id="' + uid + '_sky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + t.skyTop + '" />' +
            '<stop offset="58%" stop-color="' + t.skyMid + '" />' +
            '<stop offset="100%" stop-color="' + t.skyBottom + '" />' +
          '</linearGradient>' +
          '<radialGradient id="' + uid + '_sun" cx="50%" cy="50%" r="50%">' +
            '<stop offset="0%" stop-color="' + t.goldSoft + '" stop-opacity="0.95" />' +
            '<stop offset="60%" stop-color="' + t.gold + '" stop-opacity="0.45" />' +
            '<stop offset="100%" stop-color="' + t.gold + '" stop-opacity="0" />' +
          '</radialGradient>' +
        '</defs>' +
        '<rect width="600" height="' + h + '" fill="url(#' + uid + '_sky)" />' +
        // Delicate Thai golden stars & subtle Kanok corner filigree
        '<circle cx="46" cy="20" r="1.4" fill="' + t.goldSoft + '" opacity="0.65" />' +
        '<circle cx="152" cy="14" r="1.1" fill="' + t.goldSoft + '" opacity="0.55" />' +
        '<circle cx="418" cy="18" r="1.5" fill="' + t.goldSoft + '" opacity="0.6" />' +
        '<circle cx="554" cy="16" r="1.2" fill="' + t.goldSoft + '" opacity="0.5" />' +
        motif +
        // Contemporary Thai gold border frame line
        '<path d="M12 12 L28 12 M12 12 L12 28 M588 12 L572 12 M588 12 L588 28" stroke="' + t.gold + '" stroke-width="1.5" fill="none" opacity="0.6" />' +
      '</svg>'
    );
  }

  function gatherWorldSnapshot() {
    var lwState = null;
    var landmarks = [];
    var mapSize = 140;
    try {
      if (global.ThaiHistoryLivingWorld) {
        if (typeof global.ThaiHistoryLivingWorld.getState === "function") {
          lwState = global.ThaiHistoryLivingWorld.getState();
        }
        if (typeof global.ThaiHistoryLivingWorld.getCurrentMapSize === "function") {
          mapSize = Number(global.ThaiHistoryLivingWorld.getCurrentMapSize()) || 140;
        }
        if (typeof global.ThaiHistoryLivingWorld.getCityLandmarks === "function") {
          landmarks = global.ThaiHistoryLivingWorld.getCityLandmarks() || [];
        }
      }
    } catch (_) {}

    var rpgState = null;
    var rpgDerived = null;
    try {
      if (global.ThaiHistoryRPG) {
        if (typeof global.ThaiHistoryRPG.getState === "function") rpgState = global.ThaiHistoryRPG.getState();
        if (typeof global.ThaiHistoryRPG.getDerivedStats === "function") rpgDerived = global.ThaiHistoryRPG.getDerivedStats();
      }
    } catch (_) {}

    var vpsState = null;
    try {
      if (global.ThaiHistoryVpsClient && typeof global.ThaiHistoryVpsClient.getState === "function") {
        vpsState = global.ThaiHistoryVpsClient.getState();
      }
    } catch (_) {}

    var eraId = (lwState && lwState.eraId) ||
      (vpsState && vpsState.player && vpsState.player.eraId) ||
      (global.gameState && global.gameState.currentEra) ||
      "sukhothai";

    var hp = (lwState && typeof lwState.hp === "number")
      ? lwState.hp
      : ((rpgState && typeof rpgState.hp === "number")
        ? rpgState.hp
        : (global.gameState && typeof global.gameState.hp === "number" ? global.gameState.hp : 100));
    var maxHp = (lwState && typeof lwState.maxHp === "number")
      ? lwState.maxHp
      : ((rpgDerived && typeof rpgDerived.maxHp === "number")
        ? rpgDerived.maxHp
        : (global.gameState && typeof global.gameState.maxHp === "number" ? global.gameState.maxHp : 100));
    maxHp = Math.max(1, maxHp);
    hp = Math.max(0, Math.min(maxHp, hp));

    var energy = (lwState && typeof lwState.energy === "number") ? lwState.energy : 100;
    var maxEnergy = (lwState && typeof lwState.maxEnergy === "number") ? Math.max(1, lwState.maxEnergy) : 100;
    var hunger = (lwState && typeof lwState.hunger === "number") ? lwState.hunger : 100;
    var maxHunger = (lwState && typeof lwState.maxHunger === "number") ? Math.max(1, lwState.maxHunger) : 100;
    var level = (lwState && typeof lwState.level === "number") ? Math.max(1, lwState.level) : 1;
    var xp = (lwState && typeof lwState.xp === "number") ? Math.max(0, lwState.xp) : 0;
    var xpMax = Math.max(100, level * 100);

    var posX = (lwState && typeof lwState.posX === "number") ? lwState.posX : Math.round(mapSize / 2);
    var posY = (lwState && typeof lwState.posY === "number") ? lwState.posY : Math.round(mapSize / 2);

    var vpsEntities = (vpsState && Array.isArray(vpsState.roomEntities)) ? vpsState.roomEntities : [];
    var fieldEnemies = [];
    try {
      if (global.ThaiHistoryLivingWorld && typeof global.ThaiHistoryLivingWorld.getFieldEnemies === "function") {
        fieldEnemies = global.ThaiHistoryLivingWorld.getFieldEnemies() || [];
      }
    } catch (_) {}
    var roomEntities = vpsEntities.concat(fieldEnemies);
    var roomPlayers = (vpsState && Array.isArray(vpsState.roomPlayers)) ? vpsState.roomPlayers : [];
    var boss = (vpsState && vpsState.boss) ? vpsState.boss : null;
    var bossTelegraph = (vpsState && vpsState.bossTelegraph) ? vpsState.bossTelegraph : stageState.bossTelegraph;

    return {
      eraId: eraId,
      eraGroup: resolveEraGroup(eraId),
      cityId: (lwState && lwState.cityId) || "skt_capital",
      indoorRoom: (lwState && lwState.indoorRoom) || null,
      mapSize: Math.max(20, mapSize),
      posX: Math.max(0, Math.min(mapSize, posX)),
      posY: Math.max(0, Math.min(mapSize, posY)),
      landmarks: landmarks,
      groundItems: (lwState && Array.isArray(lwState.groundItems)) ? lwState.groundItems : [],
      trackedTarget: (lwState && lwState.trackedTarget) || null,
      roomEntities: roomEntities,
      roomPlayers: roomPlayers,
      boss: boss,
      bossTelegraph: bossTelegraph,
      myUid: (vpsState && vpsState.player && vpsState.player.uid) || "",
      hp: Math.round(hp),
      maxHp: Math.round(maxHp),
      energy: Math.round(energy),
      maxEnergy: Math.round(maxEnergy),
      hunger: Math.round(hunger),
      maxHunger: Math.round(maxHunger),
      level: level,
      xp: Math.round(xp),
      xpMax: xpMax
    };
  }

  function hydrateBannerArt(slot, t, compact) {
    if (!slot || !t) return;
    slot.setAttribute("data-era", t.key);
    slot.innerHTML =
      buildEraSvgMarkup(t.key, compact) +
      (t.artUrl
        ? '<img class="th-visual-era-art" src="' + t.artUrl + '" alt="" aria-hidden="true" tabindex="-1" draggable="false" referrerpolicy="no-referrer" decoding="async" />'
        : "") +
      '<div class="th-visual-era-scrim" aria-hidden="true"></div>' +
      '<div class="th-visual-era-caption" aria-hidden="true">' +
        '<span class="th-visual-era-name">' + t.label + '</span>' +
        '<span class="th-visual-era-sep" aria-hidden="true">·</span>' +
        '<span class="th-visual-era-sub">' + t.subtitle + '</span>' +
      '</div>';

    if (typeof slot.querySelector === "function") {
      var img = slot.querySelector(".th-visual-era-art");
      if (img && typeof img.addEventListener === "function") {
        if (img.complete && img.naturalWidth > 0) {
          img.classList.add("is-loaded");
        } else {
          img.addEventListener("load", function () {
            img.classList.add("is-loaded");
          });
          img.addEventListener("error", function () {
            img.classList.add("is-hidden");
          });
        }
      }
    }
  }

  function updateEraBackdrops(eraGroupKey) {
    if (typeof document === "undefined") return;
    var t = ERA_THEMES[eraGroupKey] || ERA_THEMES.sukhothai;
    stageState.eraGroup = t.key;

    var startSlot = document.getElementById("th-visual-start-backdrop");
    if (startSlot && startSlot.getAttribute("data-era") !== t.key) {
      hydrateBannerArt(startSlot, t, true);
    }

    var townSlot = document.getElementById("th-visual-era-backdrop");
    if (townSlot && townSlot.getAttribute("data-era") !== t.key) {
      hydrateBannerArt(townSlot, t, false);
    }
  }

  function updateGraphicalHud(snap) {
    if (typeof document === "undefined") return;
    var hudKey = snap.hp + "/" + snap.maxHp + "|" + snap.hunger + "|" + snap.energy + "/" + snap.maxEnergy + "|" + snap.level + ":" + snap.xp + "/" + snap.xpMax;
    if (hudKey === stageState.lastHudKey) return;
    stageState.lastHudKey = hudKey;

    var hpPct = Math.max(0, Math.min(100, Math.round((snap.hp / snap.maxHp) * 100)));
    var hpLevel = hpPct > 60 ? "high" : (hpPct > 30 ? "mid" : "low");
    var vitalPct = Math.max(0, Math.min(100, Math.round(((snap.hunger / snap.maxHunger) * 0.5 + (snap.energy / snap.maxEnergy) * 0.5) * 100)));
    var xpPct = Math.max(0, Math.min(100, Math.round((snap.xp / snap.xpMax) * 100)));

    var hpFill = document.getElementById("th-visual-hp-fill");
    var hpVal = document.getElementById("th-visual-hp-val");
    if (hpFill) {
      hpFill.style.width = hpPct + "%";
      hpFill.setAttribute("data-hp-level", hpLevel);
    }
    if (hpVal) hpVal.textContent = snap.hp + "/" + snap.maxHp;

    var vitalFill = document.getElementById("th-visual-vital-fill");
    var vitalVal = document.getElementById("th-visual-vital-val");
    if (vitalFill) vitalFill.style.width = vitalPct + "%";
    if (vitalVal) vitalVal.textContent = "อิ่ม " + snap.hunger + "% · แรง " + snap.energy;

    var xpFill = document.getElementById("th-visual-exp-fill");
    var xpVal = document.getElementById("th-visual-exp-val");
    if (xpFill) xpFill.style.width = xpPct + "%";
    if (xpVal) xpVal.textContent = "Lv." + snap.level + " · " + snap.xp + "/" + snap.xpMax;
  }

  function resizeCanvasHiDpi(canvas) {
    if (!canvas) return null;
    var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
    var cssW = (rect && rect.width > 40) ? Math.round(rect.width) : 560;
    var cssH = (rect && rect.height > 40) ? Math.round(rect.height) : 240;
    var dpr = Math.min(2, (typeof global.devicePixelRatio === "number" && global.devicePixelRatio > 0) ? global.devicePixelRatio : 1);
    var targetW = Math.round(cssW * dpr);
    var targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return { width: cssW, height: cssH, dpr: dpr };
  }

  function drawTopDownWorldCanvas(snap, nowMs) {
    if (typeof document === "undefined") return;
    var canvas = document.getElementById("th-visual-map-canvas");
    if (!canvas || typeof canvas.getContext !== "function") return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var dims = resizeCanvasHiDpi(canvas);
    if (!dims) return;
    var w = dims.width;
    var h = dims.height;
    var dpr = dims.dpr;
    var reduced = isReducedMotionActive();
    var theme = ERA_THEMES[snap.eraGroup] || ERA_THEMES.sukhothai;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Smooth visual coordinate interpolation (instant snap if reducedMotion is enabled)
    stageState.targetX = snap.posX;
    stageState.targetY = snap.posY;
    if (stageState.visualX === null || stageState.visualY === null || reduced) {
      stageState.visualX = snap.posX;
      stageState.visualY = snap.posY;
    } else {
      stageState.visualX += (snap.posX - stageState.visualX) * 0.28;
      stageState.visualY += (snap.posY - stageState.visualY) * 0.28;
      if (Math.abs(snap.posX - stageState.visualX) < 0.08) stageState.visualX = snap.posX;
      if (Math.abs(snap.posY - stageState.visualY) < 0.08) stageState.visualY = snap.posY;
    }

    var pad = 12;
    var mapW = Math.max(40, w - pad * 2);
    var mapH = Math.max(40, h - pad * 2);
    var toPxX = function (gx) { return pad + (gx / snap.mapSize) * mapW; };
    var toPxY = function (gy) { return pad + (gy / snap.mapSize) * mapH; };

    // 1. Base ground surface
    ctx.fillStyle = theme.groundBase;
    ctx.fillRect(0, 0, w, h);

    // 2. Terrain zones aligned with game_living_world.js getTerrainAt()
    // North river strip (ry <= 0.20)
    ctx.fillStyle = theme.waterColor;
    ctx.fillRect(pad, pad, mapW, mapH * 0.20);
    // Gentle river wave shimmer
    ctx.strokeStyle = "rgba(186, 230, 253, 0.22)";
    ctx.lineWidth = 1;
    var waveOffset = reduced ? 0 : Math.sin(nowMs / 900) * 4;
    for (var wi = 0; wi < 3; wi++) {
      var wy = pad + mapH * (0.06 + wi * 0.055);
      ctx.beginPath();
      ctx.moveTo(pad + 8 + waveOffset, wy);
      ctx.lineTo(pad + mapW * 0.42 + waveOffset, wy);
      ctx.moveTo(pad + mapW * 0.54 - waveOffset, wy);
      ctx.lineTo(pad + mapW - 10 - waveOffset, wy);
      ctx.stroke();
    }

    // SE Wilds meadow (rx >= 0.70, ry >= 0.70)
    ctx.fillStyle = theme.grassColor;
    ctx.fillRect(pad + mapW * 0.68, pad + mapH * 0.66, mapW * 0.32, mapH * 0.34);

    // SW Temple sacred courtyard (rx <= 0.35, ry >= 0.68)
    ctx.fillStyle = "rgba(234, 179, 8, 0.10)";
    ctx.fillRect(pad, pad + mapH * 0.66, mapW * 0.36, mapH * 0.34);

    // West Market wooden quarter (rx <= 0.35, ry 0.22..0.65)
    ctx.fillStyle = "rgba(180, 83, 9, 0.12)";
    ctx.fillRect(pad, pad + mapH * 0.24, mapW * 0.36, mapH * 0.40);

    // Main cross-roads connecting the central square to all districts
    ctx.strokeStyle = theme.roadColor;
    ctx.lineWidth = Math.max(4, Math.round(mapH * 0.036));
    ctx.beginPath();
    ctx.moveTo(toPxX(snap.mapSize * 0.5), toPxY(snap.mapSize * 0.12));
    ctx.lineTo(toPxX(snap.mapSize * 0.5), toPxY(snap.mapSize * 0.90));
    ctx.moveTo(toPxX(snap.mapSize * 0.18), toPxY(snap.mapSize * 0.5));
    ctx.lineTo(toPxX(snap.mapSize * 0.86), toPxY(snap.mapSize * 0.5));
    ctx.stroke();

    // Subtle tactical grid lines
    ctx.strokeStyle = "rgba(148, 163, 184, 0.10)";
    ctx.lineWidth = 1;
    for (var gi = 1; gi < 8; gi++) {
      var gxLine = pad + (mapW / 8) * gi;
      ctx.beginPath();
      ctx.moveTo(gxLine, pad);
      ctx.lineTo(gxLine, pad + mapH);
      ctx.stroke();
    }
    for (var gj = 1; gj < 4; gj++) {
      var gyLine = pad + (mapH / 4) * gj;
      ctx.beginPath();
      ctx.moveTo(pad, gyLine);
      ctx.lineTo(pad + mapW, gyLine);
      ctx.stroke();
    }

    // 3. Explicit City Wall Border (ขอบแผนที่ชัดเจน)
    ctx.strokeStyle = theme.wallColor;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(pad, pad, mapW, mapH);

    // Corner bastion markers
    ctx.fillStyle = theme.gold;
    var cornerSize = 5;
    ctx.fillRect(pad - 2, pad - 2, cornerSize, cornerSize);
    ctx.fillRect(pad + mapW - 3, pad - 2, cornerSize, cornerSize);
    ctx.fillRect(pad - 2, pad + mapH - 3, cornerSize, cornerSize);
    ctx.fillRect(pad + mapW - 3, pad + mapH - 3, cornerSize, cornerSize);

    // Wall-bump gentle glow on the bumped edge
    if (stageState.wallFlash && nowMs < stageState.wallFlash.until) {
      var flashAlpha = reduced ? 0.65 : Math.max(0.15, (stageState.wallFlash.until - nowMs) / 700);
      ctx.strokeStyle = "rgba(251, 146, 60, " + flashAlpha.toFixed(2) + ")";
      ctx.lineWidth = 5;
      ctx.beginPath();
      var fd = stageState.wallFlash.dir;
      if (fd === "north" || fd === "up") { ctx.moveTo(pad, pad); ctx.lineTo(pad + mapW, pad); }
      else if (fd === "south" || fd === "down") { ctx.moveTo(pad, pad + mapH); ctx.lineTo(pad + mapW, pad + mapH); }
      else if (fd === "west" || fd === "left") { ctx.moveTo(pad, pad); ctx.lineTo(pad, pad + mapH); }
      else if (fd === "east" || fd === "right") { ctx.moveTo(pad + mapW, pad); ctx.lineTo(pad + mapW, pad + mapH); }
      ctx.stroke();
    }

    // 4. Landmarks (วัด, ตลาด, ท่าน้ำ, โรงช่าง, โบราณสถาน, ลานเมือง ฯลฯ)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var labelFont = w < 380 ? "600 9.5px sans-serif" : "600 11px sans-serif";
    for (var li = 0; li < snap.landmarks.length; li++) {
      var lm = snap.landmarks[li];
      if (!lm) continue;
      var lx = toPxX(lm.x);
      var ly = toPxY(lm.y);
      var st = LANDMARK_STYLE[lm.id] || { short: String(lm.name || "").slice(0, 8), icon: "●", color: theme.gold };

      // Soft warm landmark halo
      ctx.fillStyle = "rgba(245, 196, 81, 0.08)";
      ctx.beginPath();
      ctx.arc(lx, ly, 13.5, 0, Math.PI * 2);
      ctx.fill();

      // Marker medallion
      ctx.fillStyle = "rgba(8, 17, 34, 0.92)";
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(lx, ly, 9.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = st.color;
      ctx.font = "700 10.5px sans-serif";
      ctx.fillText(st.icon, lx, ly + 0.5);

      // High-contrast landmark label with dark outline halo
      ctx.font = labelFont;
      var labelY = (ly + 18 < pad + mapH - 6) ? (ly + 17) : (ly - 16);
      ctx.fillStyle = "rgba(5, 11, 24, 0.92)";
      ctx.fillText(st.short, lx + 1, labelY + 1);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(st.short, lx, labelY);
    }

    // Subtle Compass Rose (top-right corner inside map)
    var crX = pad + mapW - 22;
    var crY = pad + 20;
    ctx.fillStyle = "rgba(7, 17, 36, 0.72)";
    ctx.strokeStyle = "rgba(245, 196, 81, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(crX, crY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.goldSoft;
    ctx.font = "700 8.5px sans-serif";
    ctx.fillText("น", crX, crY - 6.5);
    ctx.fillStyle = "rgba(203, 213, 225, 0.75)";
    ctx.font = "600 7.5px sans-serif";
    ctx.fillText("ต", crX, crY + 7);
    ctx.fillText("อ", crX + 7, crY + 0.5);
    ctx.fillText("ก", crX - 7, crY + 0.5);

    // 5. Ground collectible items (subtle gold dots)
    for (var gi2 = 0; gi2 < snap.groundItems.length; gi2++) {
      var it = snap.groundItems[gi2];
      if (!it || typeof it.x !== "number") continue;
      ctx.fillStyle = "rgba(253, 224, 71, 0.78)";
      ctx.beginPath();
      ctx.arc(toPxX(it.x), toPxY(it.y), 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Tracked target compass line
    if (snap.trackedTarget && typeof snap.trackedTarget.x === "number") {
      ctx.save();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(toPxX(stageState.visualX), toPxY(stageState.visualY));
      ctx.lineTo(toPxX(snap.trackedTarget.x), toPxY(snap.trackedTarget.y));
      ctx.stroke();
      ctx.restore();
    }

    // 7. Live Room Entities (NPCs & Monsters from VPS)
    for (var ei = 0; ei < snap.roomEntities.length; ei++) {
      var ent = snap.roomEntities[ei];
      if (!ent || ent.hp <= 0) continue;
      var ex = toPxX(typeof ent.x === "number" ? ent.x : snap.mapSize * 0.62);
      var ey = toPxY(typeof ent.y === "number" ? ent.y : snap.mapSize * 0.42);
      var isHostile = ent.kind === "monster" || ent.kind === "enemy" || ent.hostile === true;
      ctx.fillStyle = isHostile ? "#ef4444" : "#38bdf8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (isHostile) {
        ctx.moveTo(ex, ey - 6.5);
        ctx.lineTo(ex + 6.5, ey + 5);
        ctx.lineTo(ex - 6.5, ey + 5);
        ctx.closePath();
      } else {
        ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      ctx.font = "600 9.5px sans-serif";
      ctx.fillStyle = isHostile ? "#fecaca" : "#bae6fd";
      ctx.fillText(String(ent.name || (isHostile ? "ศัตรู" : "NPC")).slice(0, 10), ex, ey - 12);
    }

    // 8. World Boss Indicator (when active and alive)
    if (snap.boss && snap.boss.hp > 0) {
      var bx = toPxX(typeof snap.boss.x === "number" ? snap.boss.x : snap.mapSize * 0.86);
      var by = toPxY(typeof snap.boss.y === "number" ? snap.boss.y : snap.mapSize * 0.28);
      var bossPulse = reduced ? 0 : Math.sin(nowMs / 240) * 2.2;
      ctx.strokeStyle = "rgba(239, 68, 68, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 12 + bossPulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.font = "700 10px sans-serif";
      ctx.fillText("บอส", bx, by - 16);
    }

    // 9. Other online players in the room (Blind + Sighted co-play visibility)
    var playerCoordsByName = {};
    for (var pi = 0; pi < snap.roomPlayers.length; pi++) {
      var pl = snap.roomPlayers[pi];
      if (!pl || (snap.myUid && pl.uid === snap.myUid)) continue;
      var pxOther = toPxX(typeof pl.x === "number" ? pl.x : snap.mapSize * 0.5);
      var pyOther = toPxY(typeof pl.y === "number" ? pl.y : snap.mapSize * 0.5);
      var pLabel = String(pl.displayName || "เพื่อน").slice(0, 12);
      playerCoordsByName[pLabel] = { x: pxOther, y: pyOther };
      if (pl.uid) playerCoordsByName["uid:" + pl.uid] = { x: pxOther, y: pyOther };

      // Friendly emerald co-play halo
      ctx.fillStyle = "rgba(52, 211, 153, 0.18)";
      ctx.beginPath();
      ctx.arc(pxOther, pyOther, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#34d399";
      ctx.strokeStyle = "#064e3b";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pxOther, pyOther, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = "700 9.5px sans-serif";
      ctx.fillStyle = "rgba(4, 15, 20, 0.9)";
      ctx.fillText(pLabel.slice(0, 10), pxOther + 1, pyOther - 11);
      ctx.fillStyle = "#a7f3d0";
      ctx.fillText(pLabel.slice(0, 10), pxOther, pyOther - 12);
    }

    // 10. Player Character Token + Boss Telegraph Red Warning Ring (for G-key dodge)
    var px = toPxX(stageState.visualX);
    var py = toPxY(stageState.visualY);

    var activeTele = snap.bossTelegraph;
    var teleActive = Boolean(activeTele && (!activeTele.endsAt || nowMs < activeTele.endsAt) && !activeTele.dodged);
    if (teleActive) {
      var teleRadius = reduced ? 22 : (18 + Math.sin(nowMs / 110) * 5);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.95)";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(px, py, teleRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
      ctx.beginPath();
      ctx.arc(px, py, teleRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "700 11px sans-serif";
      ctx.fillStyle = "#fecaca";
      ctx.fillText("กดหลบ (G)!", px, py - 26);
    }

    // Subtle player aura ring
    ctx.strokeStyle = "rgba(245, 196, 81, 0.65)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(px, py, 10.5, 0, Math.PI * 2);
    ctx.stroke();

    // Player body circle
    ctx.fillStyle = theme.gold;
    ctx.strokeStyle = "#081224";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Facing direction indicator arrow
    var fdx = 0, fdy = -1;
    if (stageState.lastFacing === "south" || stageState.lastFacing === "down") { fdx = 0; fdy = 1; }
    else if (stageState.lastFacing === "west" || stageState.lastFacing === "left") { fdx = -1; fdy = 0; }
    else if (stageState.lastFacing === "east" || stageState.lastFacing === "right") { fdx = 1; fdy = 0; }
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px + fdx * 5.2, py + fdy * 5.2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Indoor room badge inside canvas (unboxed clean text)
    if (snap.indoorRoom) {
      ctx.fillStyle = "rgba(8, 17, 34, 0.85)";
      ctx.fillRect(pad + 6, pad + mapH - 22, 118, 16);
      ctx.fillStyle = theme.goldSoft;
      ctx.font = "700 10px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("อยู่ในอาคาร · กดออกเพื่อเดิน", pad + 10, pad + mapH - 14);
      ctx.textAlign = "center";
    }

    // 11. Floating Damage Numbers (popping upward on attack)
    for (var fi = stageState.floatingTexts.length - 1; fi >= 0; fi--) {
      var ft = stageState.floatingTexts[fi];
      var age = nowMs - ft.bornAt;
      if (age >= ft.duration) {
        stageState.floatingTexts.splice(fi, 1);
        continue;
      }
      var prog = age / ft.duration;
      var alpha = reduced ? 0.95 : Math.max(0, 1 - prog);
      var rise = reduced ? 16 : (10 + prog * 28);
      var ftx = px + (ft.offsetX || 0);
      var fty = py - rise;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = ft.isCrit ? "800 15px sans-serif" : "700 13px sans-serif";
      ctx.fillStyle = "#081122";
      ctx.fillText(ft.text, ftx + 1, fty + 1);
      ctx.fillStyle = ft.color || "#fde047";
      ctx.fillText(ft.text, ftx, fty);
      ctx.restore();
    }

    // 12. Golden Celebration Sparkles (Exam correct / Cert unlock / New Year Blessing Bell)
    for (var si = stageState.sparkles.length - 1; si >= 0; si--) {
      var sp = stageState.sparkles[si];
      var sAge = nowMs - sp.bornAt;
      if (sAge >= sp.duration) {
        stageState.sparkles.splice(si, 1);
        continue;
      }
      var sProg = sAge / sp.duration;
      if (!reduced) {
        var sx = sp.x * w + sp.vx * sProg * 65;
        var sy = sp.y * h + sp.vy * sProg * 65;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - sProg);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sx, sy, sp.size * (1 - sProg * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 12b. Sighted Tap-to-Walk Ripples
    for (var ri = stageState.tapRipples.length - 1; ri >= 0; ri--) {
      var rp = stageState.tapRipples[ri];
      var rAge = nowMs - rp.bornAt;
      if (rAge >= rp.duration) {
        stageState.tapRipples.splice(ri, 1);
        continue;
      }
      if (!reduced) {
        var rProg = rAge / rp.duration;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - rProg);
        ctx.strokeStyle = theme.goldSoft;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rp.x * w, rp.y * h, 6 + rProg * 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 12c. Live Co-Play Chat Speech Bubbles above characters (Blind + Sighted together!)
    for (var ci = stageState.chatBubbles.length - 1; ci >= 0; ci--) {
      var cb = stageState.chatBubbles[ci];
      if (nowMs >= cb.until) {
        stageState.chatBubbles.splice(ci, 1);
        continue;
      }
      var anchor = (cb.uid && playerCoordsByName["uid:" + cb.uid]) ||
        (cb.name && playerCoordsByName[cb.name]) ||
        { x: px, y: py };
      var bubbleText = String(cb.text || "").slice(0, 26);
      if (!bubbleText) continue;
      ctx.save();
      ctx.font = "600 10.5px sans-serif";
      var tw = Math.min(180, Math.max(54, bubbleText.length * 6.5 + 16));
      var bxC = Math.max(pad + tw / 2 + 4, Math.min(pad + mapW - tw / 2 - 4, anchor.x));
      var byC = Math.max(pad + 20, anchor.y - 26);
      ctx.fillStyle = "rgba(11, 25, 48, 0.94)";
      ctx.strokeStyle = theme.gold;
      ctx.lineWidth = 1.2;
      ctx.fillRect(bxC - tw / 2, byC - 11, tw, 20);
      ctx.strokeRect(bxC - tw / 2, byC - 11, tw, 20);
      ctx.fillStyle = "#fef3c7";
      ctx.textAlign = "center";
      ctx.fillText(bubbleText, bxC, byC - 1);
      ctx.restore();
    }

    // Static celebration ribbon inside canvas (especially clear in Reduced Motion mode)
    if (stageState.celebrationBanner && nowMs < stageState.celebrationBanner.until) {
      ctx.save();
      ctx.fillStyle = "rgba(24, 36, 58, 0.92)";
      ctx.strokeStyle = theme.gold;
      ctx.lineWidth = 1.6;
      var bw = Math.min(mapW - 20, 260);
      var bx0 = (w - bw) / 2;
      ctx.fillRect(bx0, pad + 8, bw, 24);
      ctx.strokeRect(bx0, pad + 8, bw, 24);
      ctx.fillStyle = theme.goldSoft;
      ctx.font = "700 11.5px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦ " + stageState.celebrationBanner.label + " ✦", w / 2, pad + 20);
      ctx.restore();
    }

    ctx.restore();
  }

  function syncBossRingOverlay(snap, nowMs) {
    if (typeof document === "undefined") return;
    var host = document.getElementById("th-visual-stage-host");
    if (!host) return;
    var activeTele = snap.bossTelegraph;
    var teleActive = Boolean(activeTele && (!activeTele.endsAt || nowMs < activeTele.endsAt) && !activeTele.dodged);
    host.classList.toggle("th-boss-telegraph-active", teleActive);
  }

  function renderFrame(nowMs) {
    var ts = typeof nowMs === "number" ? nowMs : Date.now();
    if (!isVisualStageEnabled()) return;
    var snap = gatherWorldSnapshot();
    updateEraBackdrops(snap.eraGroup);
    updateGraphicalHud(snap);
    syncBossRingOverlay(snap, ts);
    drawTopDownWorldCanvas(snap, ts);
  }

  function shouldAnimateLoop() {
    if (!isVisualStageEnabled()) return false;
    if (typeof document !== "undefined" && document.hidden) return false;
    var postHub = typeof document !== "undefined" ? document.getElementById("post-login-hub") : null;
    if (!postHub || postHub.hidden || postHub.classList.contains("hidden")) return false;
    return true;
  }

  function tickLoop() {
    stageState.rafId = null;
    if (!shouldAnimateLoop()) return;
    renderFrame(Date.now());
    var hasFx = stageState.floatingTexts.length > 0 ||
      stageState.sparkles.length > 0 ||
      stageState.tapRipples.length > 0 ||
      stageState.chatBubbles.length > 0 ||
      Boolean(stageState.wallFlash && Date.now() < stageState.wallFlash.until) ||
      Boolean(stageState.bossTelegraph && Date.now() < (stageState.bossTelegraph.endsAt || 0)) ||
      Boolean(stageState.celebrationBanner && Date.now() < stageState.celebrationBanner.until) ||
      (stageState.visualX !== null && (Math.abs(stageState.targetX - stageState.visualX) > 0.1 || Math.abs(stageState.targetY - stageState.visualY) > 0.1));

    if (hasFx && !isReducedMotionActive() && typeof global.requestAnimationFrame === "function") {
      stageState.rafId = global.requestAnimationFrame(tickLoop);
    }
  }

  function requestRender() {
    if (!isVisualStageEnabled()) return;
    if (typeof global.requestAnimationFrame === "function") {
      if (!stageState.rafId) {
        stageState.rafId = global.requestAnimationFrame(tickLoop);
      }
    } else {
      renderFrame(Date.now());
    }
  }

  function triggerWallBump(direction) {
    stageState.lastFacing = String(direction || stageState.lastFacing || "north");
    stageState.wallFlash = { dir: stageState.lastFacing, until: Date.now() + 680 };
    requestRender();
  }

  function triggerPlayerMove(direction) {
    if (direction) stageState.lastFacing = String(direction);
    requestRender();
  }

  function triggerDamageNumber(amount, opts) {
    var o = opts || {};
    var isTextLabel = typeof amount === "string" && isNaN(Number(amount));
    var dmg = isTextLabel ? 0 : Math.max(1, Math.round(Number(amount) || 0));
    var isCrit = Boolean(o.crit || o.isCrit || dmg >= 40);
    var label = o.label
      ? String(o.label)
      : (isTextLabel ? String(amount) : (isCrit ? ("CRIT -" + dmg + "!") : ("-" + dmg)));
    stageState.floatingTexts.push({
      text: label,
      color: o.color || (o.incoming ? "#f87171" : (isCrit ? "#fde047" : "#fb923c")),
      offsetX: (Math.random() - 0.5) * 24,
      bornAt: Date.now(),
      duration: 950,
      isCrit: isCrit
    });
    if (stageState.floatingTexts.length > 12) stageState.floatingTexts.shift();
    requestRender();
  }

  function triggerBossTelegraph(payload) {
    var p = payload || {};
    var durationMs = Math.max(1500, Math.min(6000, Number(p.windowMs || 3200)));
    stageState.bossTelegraph = {
      dir: p.direction || p.dir || "front",
      endsAt: Date.now() + durationMs,
      dodged: false
    };
    requestRender();
  }

  function clearBossTelegraph() {
    stageState.bossTelegraph = null;
    requestRender();
  }

  function triggerCelebration(kind, label) {
    var text = String(label || (kind === "bell" ? "รับพรระฆังปีใหม่แล้ว!" : (kind === "cert" ? "ปลดล็อกเกียรติบัตรใหม่!" : "ตอบถูกต้อง!")));
    var now = Date.now();
    stageState.celebrationBanner = { kind: kind || "gold", label: text, until: now + 2400 };
    if (!isReducedMotionActive()) {
      var palette = ["#fde047", "#f5c451", "#fef3c7", "#fbbf24"];
      for (var i = 0; i < 20; i++) {
        var ang = (Math.PI * 2 * i) / 20;
        stageState.sparkles.push({
          x: 0.5 + (Math.random() - 0.5) * 0.2,
          y: 0.45 + (Math.random() - 0.5) * 0.15,
          vx: Math.cos(ang) * (0.5 + Math.random() * 0.9),
          vy: Math.sin(ang) * (0.5 + Math.random() * 0.9) - 0.25,
          size: 2.4 + Math.random() * 2.4,
          color: palette[i % palette.length],
          bornAt: now,
          duration: 1100 + Math.random() * 450
        });
      }
      if (stageState.sparkles.length > 48) {
        stageState.sparkles.splice(0, stageState.sparkles.length - 48);
      }
    }
    // Also flash non-intrusive golden celebration halo on screen when playing in drawers (Exam / Bell)
    if (typeof document !== "undefined" && isVisualStageEnabled()) {
      var fxOverlay = document.getElementById("th-visual-fx-overlay");
      if (fxOverlay) {
        fxOverlay.textContent = "✦ " + text + " ✦";
        fxOverlay.setAttribute("data-fx-kind", kind || "gold");
        fxOverlay.classList.add("th-visual-fx-show");
        if (stageState._fxOverlayTimer) clearTimeout(stageState._fxOverlayTimer);
        stageState._fxOverlayTimer = setTimeout(function () {
          if (fxOverlay) fxOverlay.classList.remove("th-visual-fx-show");
        }, isReducedMotionActive() ? 1800 : 2200);
      }
    }
    requestRender();
  }

  function applyVisibilityPreference(enabled) {
    stageState.enabled = enabled !== false;
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.setAttribute("data-ud-visual-stage", stageState.enabled ? "on" : "off");
    }
    if (!stageState.enabled) {
      if (stageState.rafId && typeof global.cancelAnimationFrame === "function") {
        global.cancelAnimationFrame(stageState.rafId);
        stageState.rafId = null;
      }
      return;
    }
    renderFrame(Date.now());
  }

  function triggerChatBubble(senderName, text, uid) {
    var msg = String(text || "").trim();
    if (!msg) return;
    var now = Date.now();
    stageState.chatBubbles.push({
      uid: uid ? String(uid) : "",
      name: String(senderName || "").slice(0, 12),
      text: msg.slice(0, 32),
      bornAt: now,
      until: now + 4500
    });
    if (stageState.chatBubbles.length > 6) stageState.chatBubbles.shift();
    requestRender();
  }

  function handleCanvasPointerWalk(ev) {
    if (!isVisualStageEnabled() || !ev) return;
    var canvas = document.getElementById("th-visual-map-canvas");
    if (!canvas || typeof canvas.getBoundingClientRect !== "function") return;
    var rect = canvas.getBoundingClientRect();
    if (!rect || rect.width < 20 || rect.height < 20) return;

    var clickX = (typeof ev.clientX === "number" ? ev.clientX : 0) - (Number(rect.left) || 0);
    var clickY = (typeof ev.clientY === "number" ? ev.clientY : 0) - (Number(rect.top) || 0);
    var snap = gatherWorldSnapshot();
    var pad = 12;
    var mapW = Math.max(40, rect.width - pad * 2);
    var mapH = Math.max(40, rect.height - pad * 2);
    var px = pad + (snap.posX / snap.mapSize) * mapW;
    var py = pad + (snap.posY / snap.mapSize) * mapH;
    var dx = clickX - px;
    var dy = clickY - py;

    stageState.tapRipples.push({
      x: Math.max(0.02, Math.min(0.98, clickX / rect.width)),
      y: Math.max(0.02, Math.min(0.98, clickY / rect.height)),
      bornAt: Date.now(),
      duration: 420
    });
    if (stageState.tapRipples.length > 5) stageState.tapRipples.shift();

    // Clicking directly on an enemy marker attacks it; clicking near a ground item gathers it!
    var clickedEnemy = (snap.roomEntities || []).find(function (ent) {
      if (!ent || ent.kind === "loot") return false;
      var ex = pad + ((Number(ent.x) || 0) / snap.mapSize) * mapW;
      var ey = pad + ((Number(ent.y) || 0) / snap.mapSize) * mapH;
      return Math.hypot(clickX - ex, clickY - ey) <= 18;
    });
    if (clickedEnemy && global.ThaiHistoryLivingWorld && typeof global.ThaiHistoryLivingWorld.huntOrAttackNearest === "function") {
      var atkRes = global.ThaiHistoryLivingWorld.huntOrAttackNearest(1);
      var feedEl1 = document.getElementById("town-stage-last-event");
      if (feedEl1 && atkRes && atkRes.message) feedEl1.textContent = atkRes.message;
      requestRender();
      return;
    }

    var clickedItem = (snap.groundItems || []).find(function (gi) {
      if (!gi) return false;
      var gx = pad + ((Number(gi.x) || 0) / snap.mapSize) * mapW;
      var gy = pad + ((Number(gi.y) || 0) / snap.mapSize) * mapH;
      return Math.hypot(clickX - gx, clickY - gy) <= 16;
    });
    if (clickedItem && global.ThaiHistoryLivingWorld && typeof global.ThaiHistoryLivingWorld.gatherResourceHere === "function") {
      var gatRes = global.ThaiHistoryLivingWorld.gatherResourceHere();
      var feedEl2 = document.getElementById("town-stage-last-event");
      if (feedEl2 && gatRes && gatRes.message) feedEl2.textContent = gatRes.message;
      requestRender();
      return;
    }

    // If tapping very close to own character, trigger interact/gather; otherwise step toward tapped direction
    if (Math.hypot(dx, dy) < 16) {
      if (global.ThaiHistoryLivingWorld && typeof global.ThaiHistoryLivingWorld.interactHere === "function") {
        var intRes = global.ThaiHistoryLivingWorld.interactHere();
        var feedEl3 = document.getElementById("town-stage-last-event");
        if (feedEl3 && intRes && intRes.message) feedEl3.textContent = intRes.message;
      }
      requestRender();
      return;
    }

    var dir = Math.abs(dx) >= Math.abs(dy)
      ? (dx > 0 ? "east" : "west")
      : (dy > 0 ? "south" : "north");

    if (global.ThaiHistoryLivingWorld && typeof global.ThaiHistoryLivingWorld.moveStep === "function") {
      global.ThaiHistoryLivingWorld.moveStep(dir);
    } else {
      triggerPlayerMove(dir);
    }
  }

  function bindCanvasPointerWalkOnce() {
    if (stageState.canvasPointerBound || typeof document === "undefined") return;
    var canvas = document.getElementById("th-visual-map-canvas");
    if (!canvas || typeof canvas.addEventListener !== "function") return;
    stageState.canvasPointerBound = true;
    canvas.addEventListener("click", handleCanvasPointerWalk);
  }

  function bindVpsEventsOnce() {
    if (stageState.vpsSubscribed) return;
    var vps = global.ThaiHistoryVpsClient;
    if (!vps || typeof vps.subscribe !== "function") return;
    stageState.vpsSubscribed = true;
    vps.subscribe(function (evType, payload) {
      if (!isVisualStageEnabled()) return;
      if (evType === "boss_telegraph") {
        triggerBossTelegraph(payload);
      } else if (evType === "boss_dodge_ok" || evType === "boss_dodge_hit" || evType === "boss_defeated") {
        clearBossTelegraph();
        if (evType === "boss_dodge_hit" && payload) {
          triggerDamageNumber(payload.damage || 18, { incoming: true });
        } else if (evType === "boss_dodge_ok") {
          triggerCelebration("gold", "หลบบอสสำเร็จ!");
        }
      } else if (evType === "boss_damaged" && payload) {
        triggerDamageNumber(payload.damage || 25, { crit: Number(payload.damage || 0) >= 80 });
      } else if (evType === "entity_damaged" && payload) {
        triggerDamageNumber(payload.damage || 20, { crit: Boolean(payload.crit) });
      } else if (evType === "pvp_strike_result" && payload) {
        triggerDamageNumber(payload.damage || 15, {});
      } else if (evType === "chat_message" && payload && payload.text) {
        triggerChatBubble(payload.senderName || payload.displayName || "", payload.text, payload.uid || payload.senderUid || "");
      } else if (evType === "room_entities" || evType === "player_joined" || evType === "player_left" || evType === "player_moved" || evType === "auth_ok") {
        requestRender();
      }
    });
  }

  function mountVisualStage() {
    if (stageState.mounted || typeof document === "undefined") return;
    stageState.mounted = true;

    applyVisibilityPreference(isVisualStageEnabled());
    bindVpsEventsOnce();
    bindCanvasPointerWalkOnce();
    renderFrame(Date.now());

    if (typeof global.addEventListener === "function") {
      global.addEventListener("resize", function () { requestRender(); }, { passive: true });
      global.addEventListener("orientationchange", function () { requestRender(); }, { passive: true });
    }
    if (typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          if (stageState.rafId && typeof global.cancelAnimationFrame === "function") {
            global.cancelAnimationFrame(stageState.rafId);
            stageState.rafId = null;
          }
          return;
        }
        requestRender();
      });
    }

    // Battery-friendly 2.5s sync timer (sleeps completely when tab hidden or Visual Stage OFF)
    if (typeof setInterval === "function") {
      stageState.pollTimer = setInterval(function () {
        if ((typeof document !== "undefined" && document.hidden) || !isVisualStageEnabled()) return;
        bindVpsEventsOnce();
        bindCanvasPointerWalkOnce();
        if (shouldAnimateLoop()) {
          renderFrame(Date.now());
        }
      }, 2500);
    }
  }

  var api = {
    version: STAGE_VERSION,
    ERA_THEMES: ERA_THEMES,
    resolveEraGroup: resolveEraGroup,
    buildEraSvgMarkup: buildEraSvgMarkup,
    gatherWorldSnapshot: gatherWorldSnapshot,
    isEnabled: isVisualStageEnabled,
    isReducedMotion: isReducedMotionActive,
    setEnabled: applyVisibilityPreference,
    refreshNow: function () { renderFrame(Date.now()); },
    triggerWallBump: triggerWallBump,
    triggerPlayerMove: triggerPlayerMove,
    triggerDamageNumber: triggerDamageNumber,
    triggerBossTelegraph: triggerBossTelegraph,
    clearBossTelegraph: clearBossTelegraph,
    triggerCelebration: triggerCelebration,
    triggerChatBubble: triggerChatBubble,
    handleCanvasPointerWalk: handleCanvasPointerWalk,
    mount: mountVisualStage,
    getDebugState: function () {
      return {
        enabled: isVisualStageEnabled(),
        reducedMotion: isReducedMotionActive(),
        eraGroup: stageState.eraGroup,
        lastFacing: stageState.lastFacing,
        floatingCount: stageState.floatingTexts.length,
        sparkleCount: stageState.sparkles.length,
        chatBubbleCount: stageState.chatBubbles.length,
        bossTelegraphActive: Boolean(stageState.bossTelegraph && Date.now() < (stageState.bossTelegraph.endsAt || 0))
      };
    }
  };

  global.ThaiHistoryVisualStage = api;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mountVisualStage);
    } else {
      mountVisualStage();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
