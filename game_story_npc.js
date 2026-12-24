/* ==========================================================================
   THAI HISTORY – LIFE THROUGH TIME (v12.0)
   Deep Branching Narrative, NPC Memory System, 4-Region Local History
   & Verified Institutional Academic Bibliography (game_story_npc.js)
   100% Accessible for iOS VoiceOver, Android TalkBack & Windows NVDA
   ========================================================================== */
(function () {
  "use strict";

  var NPC_MEM_KEY = "th_history_npc_memory_v12";
  var npcState = {
    trust: { north: 0, isan: 0, central: 0, south: 0 },
    memories: { north: [], isan: [], central: [], south: [] },
    endings: {}
  };

  try {
    var saved = JSON.parse(localStorage.getItem(NPC_MEM_KEY) || "{}");
    if (saved && typeof saved === "object") {
      if (saved.trust) npcState.trust = Object.assign(npcState.trust, saved.trust);
      if (saved.memories) npcState.memories = Object.assign(npcState.memories, saved.memories);
      if (saved.endings) npcState.endings = saved.endings;
    }
  } catch (_) {}

  function saveNpcState() {
    try { localStorage.setItem(NPC_MEM_KEY, JSON.stringify(npcState)); } catch (_) {}
  }

  function getEl(id) { return document.getElementById(id); }

  function announceSR(msg, priority) {
    if (!msg) return;
    if (typeof window !== "undefined" && window.ThaiHistoryAnnouncer && typeof window.ThaiHistoryAnnouncer.announce === "function") {
      window.ThaiHistoryAnnouncer.announce(String(msg), priority || "polite");
      return;
    }
    if (typeof window !== "undefined" && typeof window.announce === "function") {
      try { window.announce(String(msg), priority || "polite"); return; } catch (_) {}
    }
  }

  function playSfx(name) {
    try {
      if (window.AudioEngine && typeof window.AudioEngine.playSfx === "function") {
        window.AudioEngine.playSfx(name);
      }
    } catch (_) {}
  }

  // =========================================================================
  // 4-REGION LOCAL HISTORY BRANCHING ARCS WITH REAL NPC MEMORY
  // =========================================================================
  var REGIONAL_ARCS = {
    north: {
      regionName: "ภาคเหนือ: อาณาจักรล้านนา เหมืองฝาย และอักษรธรรม",
      npcName: "พ่อหนานอินทร์ (ครูอักษรธรรมและผู้นำเหมืองฝายเชียงใหม่)",
      stages: [
        {
          title: "องก์ที่ 1: ฤดูแล้งที่เหมืองฝายลุ่มน้ำปิง",
          scene: "คุณเดินทางถึงเวียงเชียงใหม่สมัยล้านนา พ่อหนานอินทร์กำลังชวนชาวบ้านซ่อมฝายไม้ไผ่แบ่งน้ำเข้านาตามกฎ 'มังรายศาสตร์' แต่ขณะเดียวกันมีพ่อค้าต่างเมืองชวนคุณไปรับจ้างขนสินค้าได้เงินทันที คุณจะเลือกทำอะไร?",
          options: [
            {
              label: "อยู่ช่วยพ่อหนานอินทร์และชาวบ้านซ่อมเหมืองฝายตามกฎชุมชน",
              trustDelta: 2,
              memTag: "helped_weir",
              memText: "คุณร่วมแรงซ่อมเหมืองฝายช่วยชาวบ้านล้านนา",
              fb: "พ่อหนานอินทร์ยิ้มกว้างและจดจำน้ำใจของคุณไว้ 'คนมีน้ำใจต่อส่วนรวม ย่อมมีคนคอยเกื้อหนุนในวันหน้า'"
            },
            {
              label: "ขอแยกตัวไปรับจ้างขนสินค้าเพื่อหาเงินส่วนตัวก่อน",
              trustDelta: -1,
              memTag: "skipped_weir",
              memText: "คุณเลือกไปรับจ้างส่วนตัวแทนการช่วยซ่อมเหมืองฝาย",
              fb: "พ่อหนานอินทร์พยักหน้าเงียบๆ แต่จำไว้ว่าคุณยังไม่ค่อยคุ้นเคยกับระบบแบ่งปันน้ำของชุมชน"
            }
          ]
        },
        {
          title: "องก์ที่ 2: คัมภีร์ใบลานอักษรธรรมล้านนา",
          sceneByMem: function (mems) {
            if (mems.indexOf("helped_weir") !== -1) {
              return "พ่อหนานอินทร์จำได้ว่าคุณช่วยซ่อมเหมืองฝายเมื่อคราวก่อน จึงเชิญคุณเข้าหอธรรมวัดเพื่อช่วยคัดลอกและอ่านออกเสียงคัมภีร์ใบลานอักษรธรรมล้านนาให้ผู้เรียนที่มองไม่เห็นได้ฟังด้วย คุณจะช่วยอย่างไร?";
            }
            return "แม้คราวก่อนคุณจะไม่ได้อยู่ช่วยซ่อมเหมืองฝาย แต่พ่อหนานอินทร์ยังให้โอกาสคุณพิสูจน์ตัวด้วยการช่วยจัดเก็บคัมภีร์ใบลานอักษรธรรมล้านนาที่กำลังชื้นจากฝน คุณจะทำอย่างไร?";
          },
          options: [
            {
              label: "ตั้งใจผึ่งลมใบลานและช่วยถ่ายทอดความรู้เป็นเสียงอ่านให้คนทุกกลุ่มเข้าถึงได้",
              trustDelta: 2,
              memTag: "saved_lanna_text",
              memText: "คุณช่วยรักษาคัมภีร์ใบลานอักษรธรรมและถ่ายทอดด้วยเสียง",
              fb: "พ่อหนานอินทร์ชื่นชมมาก 'ภูมิปัญญาล้านนาจะไม่สูญหายเมื่อเราแบ่งปันให้ทุกคนเข้าถึงได้เท่าเทียม'"
            },
            {
              label: "รีบเก็บใบลานใส่หีบปิดตายโดยไม่ผึ่งลมให้แห้งเพื่อรีบกลับ",
              trustDelta: -1,
              memTag: "rushed_lanna_text",
              memText: "คุณรีบเก็บใบลานทั้งที่ยังชื้น",
              fb: "ใบลานบางแผ่นเริ่มขึ้นรา พ่อหนานอินทร์จึงต้องรีบนำออกมาแก้ไขและเตือนเรื่องความรอบคอบ"
            }
          ]
        }
      ],
      resolveEnding: function (trust, mems) {
        if (trust >= 3) {
          return {
            title: "ฉากจบพิเศษ (สายศรัทธาสูง): ผู้พิทักษ์เหมืองฝายและอักษรธรรมล้านนา",
            text: "พ่อหนานอินทร์จดจำทั้งความเสียสละที่เหมืองฝายและการรักษาคัมภีร์ใบลานของคุณ จึงมอบตำแหน่งผู้สืบสานภูมิปัญญาล้านนาและเชิญคุณร่วมสภาชุมชน"
          };
        }
        if (trust >= 1) {
          return {
            title: "ฉากจบสายมิตรภาพ: ผู้เรียนรู้วิถีล้านนา",
            text: "แม้ช่วงแรกจะมีสะดุดบ้าง แต่พ่อหนานอินทร์เห็นความตั้งใจแก้ไขของคุณ จึงยังคงเป็นกัลยาณมิตรและสอนภูมิปัญญาท้องถิ่นให้ต่อไป"
          };
        }
        return {
          title: "ฉากจบบทเรียน: นักเดินทางผู้เร่งรีบ",
          text: "พ่อหนานอินทร์ฝากข้อคิดว่าประวัติศาสตร์ท้องถิ่นล้านนาอยู่รอดได้เพราะความร่วมแรงร่วมใจ คุณสามารถย้อนกลับมาเลือกเส้นทางใหม่ได้เสมอครับ"
        };
      }
    },

    isan: {
      regionName: "ภาคอีสาน: ลุ่มน้ำมูล วัฒนธรรมทวารวดี ผ้าไหมมัดหมี่ และหมอลำ",
      npcName: "ยายคำปุ่น (ครูช่างทอผ้าไหมมัดหมี่และแม่ครูหมอลำลุ่มน้ำมูล)",
      stages: [
        {
          title: "องก์ที่ 1: เสียงแคนและลวดลายผ้าไหมแห่งชุมชนโบราณ",
          scene: "คุณมาเยือนชุมชนลุ่มน้ำมูลที่มีร่องรอยชุมชนโบราณยุคทวารวดี ยายคำปุ่นกำลังถ่ายทอดลายผ้าไหมมัดหมี่และกลอนลำประวัติศาสตร์ท้องถิ่น แต่เยาวชนบางส่วนคิดว่าเรื่องเก่าล้าสมัย คุณจะช่วยยายคำปุ่นอย่างไร?",
          options: [
            {
              label: "ช่วยบันทึกเสียงกลอนลำและอธิบายลวดลายผ้าไหมด้วยคำบรรยายสัมผัสให้คนรุ่นใหม่และคนตาบอดเข้าใจ",
              trustDelta: 2,
              memTag: "recorded_morlam",
              memText: "คุณช่วยบันทึกเสียงกลอนลำและลายผ้าไหมมัดหมี่",
              fb: "ยายคำปุ่นดีใจจนน้ำตาคลอ และจดจำว่าคุณคือคนที่เห็นคุณค่ารากเหง้าอีสานอย่างแท้จริง"
            },
            {
              label: "บอกยายคำปุ่นว่าควรเลิกทอผ้ามือแล้วหันไปซื้อผ้าโรงงานแทนทั้งหมด",
              trustDelta: -1,
              memTag: "dismissed_silk",
              memText: "คุณเสนอให้เลิกทอผ้าไหมพื้นบ้าน",
              fb: "ยายคำปุ่นถอนหายใจเบาๆ และอธิบายว่าผ้าไหมมัดหมี่คือความทรงจำของบรรพบุรุษ ไม่ใช่แค่ผืนผ้า"
            }
          ]
        },
        {
          title: "องก์ที่ 2: ตลาดแลกเปลี่ยนและน้ำใจชุมชนอีสาน",
          sceneByMem: function (mems) {
            if (mems.indexOf("recorded_morlam") !== -1) {
              return "ยายคำปุ่นจำเสียงกลอนลำที่คุณช่วยบันทึกไว้ได้ จึงชวนคุณร่วมจัดงานบุญผะเหวดและตลาดภูมิปัญญาเพื่อสร้างรายได้ให้ผู้สูงอายุในหมู่บ้าน คุณจะวางแผนอย่างไร?";
            }
            return "แม้ก่อนหน้านี้คุณจะยังลังเลเรื่องคุณค่าผ้าทอมือ แต่ยายคำปุ่นชวนคุณมาร่วมสังเกตงานบุญผะเหวดเพื่อให้เห็นพลังของชุมชนอีสาน คุณจะเลือกทำอะไร?";
          },
          options: [
            {
              label: "จัดพื้นที่ให้ผู้เฒ่าเล่าประวัติชุมชนคู่กับเสียงแคนและขายผ้าไหมอย่างเป็นธรรม",
              trustDelta: 2,
              memTag: "fair_isan_market",
              memText: "คุณช่วยจัดตลาดภูมิปัญญาอีสานอย่างเป็นธรรม",
              fb: "ชาวบ้านชื่นชมทั่วทั้งงาน ยายคำปุ่นกล่าวว่าคุณทำให้ทั้งเศรษฐกิจและวัฒนธรรมเดินคู่กันได้อย่างงดงาม"
            },
            {
              label: "รับซื้อผ้าไหมจากชาวบ้านราคาถูกมากๆ เพื่อเอาไปขายต่อแพงๆ คนเดียว",
              trustDelta: -1,
              memTag: "unfair_isan_trade",
              memText: "คุณกดราคารับซื้อผ้าไหมจากชาวบ้าน",
              fb: "ยายคำปุ่นเตือนด้วยความเมตตาว่าการค้าที่ไม่เป็นธรรมจะทำให้ชุมชนเสื่อมศรัทธา"
            }
          ]
        }
      ],
      resolveEnding: function (trust) {
        if (trust >= 3) {
          return {
            title: "ฉากจบพิเศษ (สายศรัทธาสูง): ทูตวัฒนธรรมลุ่มน้ำมูล",
            text: "ยายคำปุ่นจดจำทุกความตั้งใจของคุณ และมอบผ้าไหมมัดหมี่ลายโบราณพร้อมบันทึกกลอนลำประวัติศาสตร์ให้คุณนำไปเผยแพร่ทั่วประเทศ"
          };
        }
        if (trust >= 1) {
          return {
            title: "ฉากจบสายมิตรภาพ: เพื่อนใหม่แห่งดินแดนอีสาน",
            text: "ยายคำปุ่นเปิดใจรับคุณเป็นลูกหลานและชวนกลับมาเรียนรู้เรื่องราวโบราณสถานลุ่มน้ำมูลอีกในฤดูหน้า"
          };
        }
        return {
          title: "ฉากจบบทเรียน: ผู้ยังต้องเปิดใจฟังเสียงท้องถิ่น",
          text: "ยายคำปุ่นฝากข้อคิดว่าการพัฒนาที่ยั่งยืนต้องเริ่มจากการเคารพคนในชุมชน ลองเล่นใหม่อีกครั้งเพื่อปลดล็อกฉากจบพิเศษครับ"
        };
      }
    },

    central: {
      regionName: "ภาคกลาง: ลุ่มน้ำเจ้าพระยา ตลาดน้ำนานาชาติ และวิถีเรือนไทย",
      npcName: "แม่หญิงบัวทอง (แม่ค้าตลาดน้ำอยุธยาและผู้เชื่อมมิตรภาพต่างแดน)",
      stages: [
        {
          title: "องก์ที่ 1: เรือสำเภาต่างชาติที่ท่าตลาดน้ำอยุธยา",
          scene: "คุณอยู่ที่ตลาดน้ำกรุงศรีอยุธยา มีเรือพ่อค้าจากจีน ญี่ปุ่น และเปอร์เซียเข้ามาเทียบท่า แม่หญิงบัวทองเห็นพ่อค้าต่างชาติไม่รู้ราคาสินค้าและกำลังถูกคนโก่งราคา คุณจะช่วยอย่างไร?",
          options: [
            {
              label: "บอกราคามาตรฐานตามจริงและช่วยแม่หญิงบัวทองสื่อสารอย่างซื่อสัตย์",
              trustDelta: 2,
              memTag: "honest_ayutthaya",
              memText: "คุณช่วยรักษาความซื่อสัตย์ทางการค้าที่ตลาดน้ำอยุธยา",
              fb: "แม่หญิงบัวทองยิ้มภูมิใจและจดจำความซื่อตรงของคุณไว้ 'ชื่อเสียงเมืองท่าของเราอยู่ที่ความซื่อสัตย์นี่แหละเจ้าค่ะ'"
            },
            {
              label: "แอบร่วมมือโก่งราคาเพื่อแบ่งกำไรก้อนโต",
              trustDelta: -1,
              memTag: "overcharged_trader",
              memText: "คุณแอบโก่งราคาพ่อค้าต่างชาติ",
              fb: "แม่หญิงบัวทองส่ายหน้าและจำเรื่องนี้ไว้ เพราะการเอาเปรียบทำให้พ่อค้าต่างแดนเสียความเชื่อมั่นในบ้านเมือง"
            }
          ]
        },
        {
          title: "องก์ที่ 2: น้ำหลากลุ่มน้ำเจ้าพระยาและการพึ่งพาอาศัย",
          sceneByMem: function (mems) {
            if (mems.indexOf("honest_ayutthaya") !== -1) {
              return "เข้าสู่ฤดูน้ำหลาก แม่หญิงบัวทองจำความซื่อสัตย์ของคุณได้ดี จึงมาขอให้คุณช่วยประสานเรือส่งอาหารและยาให้ชุมชนเรือนแพริมน้ำ คุณจะทำอย่างไร?";
            }
            return "เข้าสู่ฤดูน้ำหลาก แม่หญิงบัวทองกำลังระดมเรือช่วยชาวบ้านริมน้ำ แม้คราวก่อนจะมีความเห็นไม่ตรงกันเรื่องราคาสินค้า แต่ครั้งนี้เธอชวนคุณมาร่วมช่วยผู้เดือดร้อน คุณจะเลือกอย่างไร?";
          },
          options: [
            {
              label: "ร่วมพายเรือส่งอาหาร ยา และดูแลผู้สูงอายุกับคนพิการริมน้ำก่อน",
              trustDelta: 2,
              memTag: "flood_rescue",
              memText: "คุณช่วยพายเรือส่งอาหารและดูแลกลุ่มเปราะบางช่วงน้ำหลาก",
              fb: "แม่หญิงบัวทองซาบซึ้งใจมาก ชุมชนริมน้ำเจ้าพระยารอดพ้นวิกฤตน้ำหลากไปได้อย่างปลอดภัย"
            },
            {
              label: "กักตุนข้าวสารไว้ขายราคาแพงช่วงน้ำท่วม",
              trustDelta: -1,
              memTag: "hoarded_rice",
              memText: "คุณกักตุนข้าวสารช่วงน้ำหลาก",
              fb: "ชาวบ้านเดือดร้อนหนัก แม่หญิงบัวทองเตือนว่าการซ้ำเติมผู้เดือดร้อนขัดต่อจริยธรรมชุมชนอย่างยิ่ง"
            }
          ]
        }
      ],
      resolveEnding: function (trust) {
        if (trust >= 3) {
          return {
            title: "ฉากจบพิเศษ (สายศรัทธาสูง): เศรษฐีผู้ทรงธรรมแห่งเจ้าพระยา",
            text: "แม่หญิงบัวทองจดจำทั้งความซื่อสัตย์ที่ตลาดน้ำและน้ำใจช่วงน้ำหลาก ชื่อเสียงของคุณเป็นที่ยอมรับทั้งในหมู่ชาวบ้านและพ่อค้านานาชาติ"
          };
        }
        if (trust >= 1) {
          return {
            title: "ฉากจบสายมิตรภาพ: สหายร่วมสายน้ำเจ้าพระยา",
            text: "แม่หญิงบัวทองยินดีที่ได้ร่วมงานกับคุณและพร้อมเล่าเกร็ดประวัติศาสตร์ตลาดน้ำภาคกลางให้ฟังเสมอ"
          };
        }
        return {
          title: "ฉากจบบทเรียน: กำไรระยะสั้นที่ไม่ยั่งยืน",
          text: "แม่หญิงบัวทองเตือนใจว่าความเชื่อใจสร้างยากแต่เสียได้ง่าย คุณสามารถลองเลือกเส้นทางใหม่เพื่อสร้างศรัทธาได้ครับ"
        };
      }
    },

    south: {
      regionName: "ภาคใต้: เมืองท่าศรีวิชัย-ปัตตานี และสังคมพหุวัฒนธรรม",
      npcName: "บังดล (นายท้ายเรือประมงและผู้เฒ่าชุมชนพหุวัฒนธรรมภาคใต้)",
      stages: [
        {
          title: "องก์ที่ 1: มรสุมอ่าวไทยและสัญญาณเดินเรือ",
          scene: "คุณเดินทางสู่เมืองท่าภาคใต้ในฤดูมรสุม บังดลกำลังเตรียมอาหารฮาลาลและตรวจอุปกรณ์ความปลอดภัยบนเรือเพื่อต้อนรับคณะศึกษาดูงานที่มีทั้งชาวพุทธ มุสลิม และจีน คุณจะช่วยเตรียมงานอย่างไร?",
          options: [
            {
              label: "ช่วยจัดแยกภาชนะอาหารฮาลาลอย่างเคร่งครัดและตรวจเสื้อชูชีพครบทุกคน",
              trustDelta: 2,
              memTag: "respected_halal",
              memText: "คุณเคารพหลักฮาลาลและดูแลความปลอดภัยทางทะเลอย่างเคร่งครัด",
              fb: "บังดลยิ้มอบอุ่นและจดจำความใส่ใจของคุณ 'ความเคารพซึ่งกันและกันคือสมอเรือที่ทำให้ชุมชนภาคใต้เข้มแข็ง'"
            },
            {
              label: "บอกว่าไม่ต้องแยกภาชนะก็ได้จะได้ประหยัดเวลา",
              trustDelta: -1,
              memTag: "ignored_halal",
              memText: "คุณละเลยการแยกภาชนะอาหารฮาลาล",
              fb: "บังดลอธิบายอย่างสุภาพว่าหลักศาสนาเป็นเรื่องสำคัญมากในสังคมพหุวัฒนธรรมและต้องใส่ใจทุกรายละเอียด"
            }
          ]
        },
        {
          title: "องก์ที่ 2: โบราณสถานศรีวิชัยและเศรษฐกิจชุมชนชายฝั่ง",
          sceneByMem: function (mems) {
            if (mems.indexOf("respected_halal") !== -1) {
              return "บังดลประทับใจความใส่ใจพหุวัฒนธรรมของคุณ จึงชวนคุณร่วมออกแบบเส้นทางท่องเที่ยวเชิงประวัติศาสตร์ศรีวิชัย-ปัตตานีที่เข้าถึงได้สำหรับคนตาบอดและทุกคน คุณจะเน้นจุดไหน?";
            }
            return "บังดลชวนคุณมาร่วมเรียนรู้ประวัติศาสตร์เมืองท่าศรีวิชัยและวิถีประมงพื้นบ้าน เพื่อให้เข้าใจรากเหง้าพหุวัฒนธรรมภาคใต้มากขึ้น คุณจะเสนอแนวทางใด?";
          },
          options: [
            {
              label: "สร้างสื่อเสียงบรรยายประวัติศาสตร์เมืองท่าโบราณคู่กับการอนุรักษ์ป่าชายเลนและประมงยั่งยืน",
              trustDelta: 2,
              memTag: "sustainable_south",
              memText: "คุณร่วมออกแบบสื่อเสียงประวัติศาสตร์ภาคใต้และอนุรักษ์ป่าชายเลน",
              fb: "บังดลชื่นชมมาก ทั้งคนในชุมชนและนักท่องเที่ยวต่างได้เรียนรู้ประวัติศาสตร์และรักษ์ทะเลไปพร้อมกัน"
            },
            {
              label: "เสนอให้ถมป่าชายเลนทำลานจอดรถขนาดใหญ่ทั้งหมด",
              trustDelta: -1,
              memTag: "cut_mangrove",
              memText: "คุณเสนอให้ถมป่าชายเลน",
              fb: "บังดลเตือนว่าป่าชายเลนคือเกราะกันคลื่นมรสุมและแหล่งอนุบาลสัตว์น้ำของชาวบ้านมาหลายชั่วอายุคน"
            }
          ]
        }
      ],
      resolveEnding: function (trust) {
        if (trust >= 3) {
          return {
            title: "ฉากจบพิเศษ (สายศรัทธาสูง): สะพานเชื่อมใจพหุวัฒนธรรมแดนใต้",
            text: "บังดลจดจำความเคารพต่อความหลากหลายและการรักษ์ทะเลของคุณ ชุมชนภาคใต้ยกย่องคุณเป็นมิตรแท้แห่งคาบสมุทร"
          };
        }
        if (trust >= 1) {
          return {
            title: "ฉากจบสายมิตรภาพ: แขกผู้ทรงเกียรติแห่งเมืองท่าภาคใต้",
            text: "บังดลชวนคุณจิบชาชักและแลกเปลี่ยนเรื่องราวเส้นทางเดินเรือโบราณศรีวิชัยอย่างเป็นกันเอง"
          };
        }
        return {
          title: "ฉากจบบทเรียน: ก้าวแรกสู่การเข้าใจสังคมพหุวัฒนธรรม",
          text: "บังดลให้กำลังใจให้ลองกลับมาเรียนรู้วิถีชีวิตและความหลากหลายของภาคใต้อีกครั้งครับ"
        };
      }
    }
  };

  // =========================================================================
  // VERIFIED INSTITUTIONAL & PRIMARY BIBLIOGRAPHY (NO FABRICATED PAGE NUMBERS)
  // =========================================================================
  var VERIFIED_BIBLIOGRAPHY = [
    {
      cat: "history",
      title: "ฐานข้อมูลจารึกในประเทศไทย (เช่น จารึกพ่อขุนรามคำแหง หลักที่ 1) - ศูนย์มานุษยวิทยาสิรินธร (องค์การมหาชน)",
      note: "แหล่งข้อมูลปฐมภูมิดิจิทัลสำหรับตรวจสอบคำอ่าน คำแปล และบริบททางประวัติศาสตร์ของศิลาจารึกสมัยสุโขทัย ล้านนา และอยุธยา",
      url: "https://db.sac.or.th/inscriptions/"
    },
    {
      cat: "history",
      title: "กรมศิลปากร กระทรวงวัฒนธรรม (คลังข้อมูลโบราณสถาน ประวัติศาสตร์ และมรดกศิลปวัฒนธรรมไทย)",
      note: "หน่วยงานหลักด้านประวัติศาสตร์ โบราณคดี พิพิธภัณฑสถานแห่งชาติ และเอกสารจดหมายเหตุแห่งชาติของประเทศไทย",
      url: "https://www.finearts.go.th/"
    },
    {
      cat: "history",
      title: "สำนักหอสมุดแห่งชาติ กรมศิลปากร (เอกสารโบราณ คัมภีร์ใบลาน และหนังสือหายาก)",
      note: "แหล่งเก็บรักษาต้นฉบับเอกสารโบราณ จดหมายเหตุ และวรรณคดีไทยฉบับมาตรฐาน",
      url: "https://www.nlt.go.th/"
    },
    {
      cat: "local",
      title: "ศูนย์มานุษยวิทยาสิรินธร (องค์การมหาชน) - คลังข้อมูลชาติพันธุ์และประวัติศาสตร์ท้องถิ่น 4 ภาค",
      note: "แหล่งอ้างอิงเรื่องวัฒนธรรมท้องถิ่น เหมืองฝายล้านนา ชุมชนลุ่มน้ำมูล เรือนไทยภาคกลาง และสังคมพหุวัฒนธรรมภาคใต้",
      url: "https://www.sac.or.th/"
    },
    {
      cat: "local",
      title: "UNESCO World Heritage Centre - แหล่งมรดกโลกในประเทศไทย (สุโขทัย อยุธยา บ้านเชียง ศรีเทพ ภูพระบาท)",
      note: "เอกสารขึ้นทะเบียนมรดกโลกอย่างเป็นทางการขององค์การยูเนสโก",
      url: "https://whc.unesco.org/en/statesparties/th"
    },
    {
      cat: "thai",
      title: "สำนักงานราชบัณฑิตยสภา (พจนานุกรมฉบับราชบัณฑิตยสถาน หลักเกณฑ์คำราชาศัพท์ และคำยืมภาษาต่างประเทศ)",
      note: "มาตรฐานอ้างอิงด้านการใช้ภาษาไทย คำราชาศัพท์ ระดับภาษา และหลักอักขรวิธี",
      url: "https://www.orst.go.th/"
    },
    {
      cat: "rights",
      title: "สำนักงานคณะกรรมการกฤษฎีกา - พ.ร.บ.ส่งเสริมและพัฒนาคุณภาพชีวิตคนพิการ พ.ศ. 2550 และที่แก้ไขเพิ่มเติม",
      note: "แหล่งอ้างอิงกฎหมายไทยฉบับทางการเรื่องสิทธิคนพิการ การไม่เลือกปฏิบัติ และสิ่งอำนวยความสะดวกที่เข้าถึงได้",
      url: "https://www.krisdika.go.th/"
    }
  ];

  var curRegionKey = "north";
  var curStageIdx = 0;

  function trustLabel(score) {
    if (score >= 3) return "ศรัทธาสูงมาก (" + score + ")";
    if (score >= 1) return "เป็นมิตร (" + score + ")";
    if (score === 0) return "เพิ่งรู้จัก (0)";
    return "ระแวง (" + score + ")";
  }

  function renderNpcMemoryPanel() {
    var ul = getEl("snpc-memory-log");
    if (!ul) return;
    ul.innerHTML = "";
    ["north", "isan", "central", "south"].forEach(function (rk) {
      var arc = REGIONAL_ARCS[rk];
      var t = npcState.trust[rk] || 0;
      var mems = npcState.memories[rk] || [];
      var endTitle = npcState.endings[rk] || "ยังเล่นไม่จบเส้นทางนี้";
      var li = document.createElement("li");
      li.textContent =
        arc.npcName +
        " | ระดับความสัมพันธ์: " + trustLabel(t) +
        " | สิ่งที่จำได้: " + (mems.length ? mems.join("; ") : "ยังไม่มีเหตุการณ์") +
        " | ตอนจบที่ปลดล็อก: " + endTitle;
      ul.appendChild(li);
    });
  }

  function renderRegionalStage() {
    var arc = REGIONAL_ARCS[curRegionKey] || REGIONAL_ARCS.north;
    var titleEl = getEl("snpc-stage-title");
    var npcEl = getEl("snpc-npc-status");
    var sceneEl = getEl("snpc-stage-scene");
    var optsEl = getEl("snpc-stage-opts");
    var fbEl = getEl("snpc-stage-fb");
    var nextBtn = getEl("btn-snpc-next");

    if (npcEl) {
      npcEl.textContent = "ภูมิภาค: " + arc.regionName + " | ตัวละคร: " + arc.npcName + " | ความสัมพันธ์: " + trustLabel(npcState.trust[curRegionKey] || 0);
    }

    if (curStageIdx >= arc.stages.length) {
      var endObj = arc.resolveEnding(npcState.trust[curRegionKey] || 0, npcState.memories[curRegionKey] || []);
      npcState.endings[curRegionKey] = endObj.title;
      saveNpcState();
      renderNpcMemoryPanel();
      if (titleEl) titleEl.textContent = endObj.title;
      if (sceneEl) sceneEl.textContent = endObj.text;
      if (optsEl) optsEl.innerHTML = "";
      if (fbEl) fbEl.textContent = "บันทึกความทรงจำของตัวละครและฉากจบนี้ลงสมุดความสัมพันธ์เรียบร้อยแล้วครับ";
      if (nextBtn) nextBtn.textContent = "เริ่มเล่นภูมิภาคนี้ใหม่อีกครั้ง (ลองเลือกเส้นทางอื่น)";
      announceSR(endObj.title + " " + endObj.text);
      return;
    }

    var st = arc.stages[curStageIdx];
    var memTags = npcState.memories[curRegionKey + "_tags"] || [];
    var sceneText = typeof st.sceneByMem === "function" ? st.sceneByMem(memTags) : st.scene;
    if (titleEl) titleEl.textContent = st.title;
    if (sceneEl) sceneEl.textContent = sceneText;
    if (fbEl) fbEl.textContent = "";
    if (nextBtn) nextBtn.textContent = "ไปองก์ถัดไป (ดูผลจากการจำได้ของ NPC)";
    if (!optsEl) return;
    optsEl.innerHTML = "";
    st.options.forEach(function (opt, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = (i + 1) + ". " + opt.label;
      b.addEventListener("click", function () {
        npcState.trust[curRegionKey] = (npcState.trust[curRegionKey] || 0) + opt.trustDelta;
        npcState.memories[curRegionKey] = npcState.memories[curRegionKey] || [];
        if (npcState.memories[curRegionKey].indexOf(opt.memText) === -1) {
          npcState.memories[curRegionKey].push(opt.memText);
        }
        var tagKey = curRegionKey + "_tags";
        npcState.memories[tagKey] = npcState.memories[tagKey] || [];
        if (npcState.memories[tagKey].indexOf(opt.memTag) === -1) {
          npcState.memories[tagKey].push(opt.memTag);
        }
        saveNpcState();
        renderNpcMemoryPanel();
        if (fbEl) fbEl.textContent = opt.fb + " (ความสัมพันธ์กับ " + arc.npcName.split(" ")[0] + ": " + trustLabel(npcState.trust[curRegionKey]) + ")";
        playSfx(opt.trustDelta > 0 ? "victory" : "error");
        announceSR(fbEl ? fbEl.textContent : opt.fb);
      });
      optsEl.appendChild(b);
    });
  }

  function renderBibliography() {
    var sel = getEl("select-snpc-bib-filter");
    var ul = getEl("snpc-bib-list");
    if (!ul) return;
    var cat = sel ? sel.value : "all";
    ul.innerHTML = "";
    VERIFIED_BIBLIOGRAPHY.forEach(function (item) {
      if (cat !== "all" && item.cat !== cat) return;
      var li = document.createElement("li");
      li.style.marginBottom = "10px";
      var strong = document.createElement("strong");
      strong.textContent = item.title;
      var p = document.createElement("p");
      p.style.margin = "4px 0";
      p.textContent = item.note;
      var a = document.createElement("a");
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "เปิดแหล่งอ้างอิงทางการ: " + item.url;
      li.appendChild(strong);
      li.appendChild(p);
      li.appendChild(a);
      ul.appendChild(li);
    });
  }

  function switchSnpcTab(panelId) {
    var map = {
      "snpc-panel-regions": "btn-snpc-tab-regions",
      "snpc-panel-bib": "btn-snpc-tab-bib"
    };
    Object.keys(map).forEach(function (pid) {
      var active = pid === panelId;
      var el = getEl(pid);
      if (el) el.classList.toggle("hidden", !active);
      var tb = getEl(map[pid]);
      if (tb) {
        tb.setAttribute("aria-selected", active ? "true" : "false");
        tb.classList.toggle("btn-primary", active);
      }
    });
    if (panelId === "snpc-panel-regions") {
      renderRegionalStage();
      renderNpcMemoryPanel();
    }
    if (panelId === "snpc-panel-bib") {
      renderBibliography();
    }
  }

  function bindClick(id, fn) {
    var el = getEl(id);
    if (el && !el.dataset.snpcBound) {
      el.dataset.snpcBound = "1";
      el.addEventListener("click", fn);
    }
  }

  function initStoryNpc() {
    bindClick("btn-open-story-npc", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var sc = getEl("screen-story-npc");
      if (sc) sc.classList.remove("hidden");
      var h = getEl("story-npc-heading");
      if (h) h.focus();
      switchSnpcTab("snpc-panel-regions");
      announceSR("เข้าสู่โหมดประวัติศาสตร์ท้องถิ่น 4 ภาค ระบบความทรงจำ NPC และบรรณานุกรมวิชาการแล้วครับ");
    });

    bindClick("btn-close-story-npc", function () {
      var screens = document.querySelectorAll(".screen");
      screens.forEach(function (s) { s.classList.add("hidden"); });
      var st = getEl("screen-start");
      if (st) st.classList.remove("hidden");
      var h = getEl("start-heading");
      if (h) h.focus();
      announceSR("กลับสู่หน้าแรกแล้วครับ");
    });

    bindClick("btn-snpc-tab-regions", function () { switchSnpcTab("snpc-panel-regions"); announceSR("แท็บประวัติศาสตร์ท้องถิ่น 4 ภาคและระบบความทรงจำตัวละคร"); });
    bindClick("btn-snpc-tab-bib", function () { switchSnpcTab("snpc-panel-bib"); announceSR("แท็บบรรณานุกรมและแหล่งอ้างอิงวิชาการที่ตรวจสอบได้จริง"); });

    var regSel = getEl("select-snpc-region");
    if (regSel && !regSel.dataset.snpcBound) {
      regSel.dataset.snpcBound = "1";
      regSel.addEventListener("change", function () {
        curRegionKey = regSel.value || "north";
        curStageIdx = 0;
        renderRegionalStage();
        announceSR("เปลี่ยนภูมิภาคเป็น " + (REGIONAL_ARCS[curRegionKey] ? REGIONAL_ARCS[curRegionKey].regionName : curRegionKey));
      });
    }

    bindClick("btn-snpc-next", function () {
      var arc = REGIONAL_ARCS[curRegionKey] || REGIONAL_ARCS.north;
      if (curStageIdx >= arc.stages.length) {
        curStageIdx = 0;
      } else {
        curStageIdx++;
      }
      renderRegionalStage();
    });

    bindClick("btn-snpc-reset-memory", function () {
      npcState = { trust: { north: 0, isan: 0, central: 0, south: 0 }, memories: { north: [], isan: [], central: [], south: [] }, endings: {} };
      saveNpcState();
      curStageIdx = 0;
      renderRegionalStage();
      renderNpcMemoryPanel();
      announceSR("รีเซ็ตความทรงจำตัวละคร NPC ทั้ง 4 ภาคเรียบร้อยแล้วครับ");
    });

    var bibSel = getEl("select-snpc-bib-filter");
    if (bibSel && !bibSel.dataset.snpcBound) {
      bibSel.dataset.snpcBound = "1";
      bibSel.addEventListener("change", renderBibliography);
    }
  }

  window.ThaiHistoryStoryNPC = {
    version: "15.0.13",
    init: initStoryNpc,
    getState: function () { return npcState; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initStoryNpc);
  } else {
    initStoryNpc();
  }
})();