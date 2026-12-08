// =========================================================================
// 60FPS HAND-PAINTED 2D RPG ENGINE (Zero CDN Dependency, Zero Green Boxes!)
// - Renders full-opacity hand-painted maps directly (Multi-level Beidan Sect,
//   Duoshi Sect, Indoor Hall, Indoor Library, Bamboo Forest, Spider Cave, Parallel World)
// - Global WASD + Arrow Key movement + Touch D-Pad
// - Smooth Mouse / Touch Drag Camera Panning to view the entire map
// - Direct Click / Tap on ALL building plaques, NPCs, portals, chests, secrets & monsters
// - Soft-feathered original 喵喵大王 (green cape) & 熱血小汪 artwork on main maps
// - 4-direction chibi vector sprite sheets in 築基期 Easter Egg 「平行時空」
// - Live environmental FX: petals, butterflies, fireflies, pond ripples, waterfall & lantern glow
// =========================================================================
const RPG_WORLD_W = 1376;
const RPG_WORLD_H = 768;
const RPG_TILE = 40;

const RPG_ITEMS = {
  bamboo_sword: { id: "bamboo_sword", name: "青竹靈劍", slot: "weapon", atk: 4, hp: 0, price: 30, icon: "🎋", desc: "基礎修仙武器，攻擊力 +4" },
  iron_sword:   { id: "iron_sword",   name: "玄鐵破魔劍", slot: "weapon", atk: 9, hp: 0, price: 85, icon: "⚔️", desc: "多乨宗精鍛，攻擊力 +9" },
  gold_sword:   { id: "gold_sword",   name: "宗主金竹劍", slot: "weapon", atk: 15, hp: 1, price: 180, icon: "✨", desc: "被單宗鎮宗神劍，攻擊 +15、生命 +1" },
  cloth_robe:   { id: "cloth_robe",   name: "青竹外門袍", slot: "robe", atk: 0, hp: 1, price: 35, icon: "👘", desc: "輕便修煉服，最大生命值 +1" },
  bedsheet_robe:{ id: "bedsheet_robe",name: "金絲被單袍", slot: "robe", atk: 2, hp: 2, price: 110, icon: "🛏️", desc: "祖傳被單縫製，攻擊 +2、最大生命 +2" },
  jade_pendant: { id: "jade_pendant", name: "翡翠宗主玉佩", slot: "accessory", atk: 5, hp: 1, price: 140, icon: "🟢", desc: "靈氣溫潤，攻擊 +5、最大生命 +1" },
  heal_pill:    { id: "heal_pill",    name: "回春靈丹", slot: "consumable", heal: 2, price: 20, icon: "💊", desc: "戰鬥或平時回復 2 顆生命值" },
  xp_talisman:  { id: "xp_talisman",  name: "聚靈修為符", slot: "consumable", xp: 35, price: 45, icon: "📜", desc: "使用後立即獲得 +35 修為" }
};

const RPG_QUEST_DEFS = [
  { id: "q_duoshi_1", npc: "duoshi_master", title: "初入多乨宗・天外靈文", desc: "前往藏經閣或靜心修煉，累計完成 3 次單字修煉。", type: "study", target: 3, rewardXp: 50, rewardStones: 40, rewardItem: "bamboo_sword" },
  { id: "q_qinghan_1", npc: "su_qinghan", title: "蘇清寒的詞彙考驗", desc: "累計熟悉 10 個英文單字（或於靜心修煉答題）。", type: "mastered", target: 10, rewardXp: 60, rewardStones: 50 },
  { id: "q_wang_1", npc: "wang_xiaopang", title: "整頓被單宗山門", desc: "前往新手竹林探索，並擊敗 1 隻搗亂的妖獸。", type: "kills", target: 1, rewardXp: 65, rewardStones: 55 },
  { id: "q_xiaoyao_1", npc: "su_xiaoyao", title: "採集竹林靈草", desc: "在新手竹林採集 1 株靈草交給蘇小藥煉丹。", type: "herb", target: 1, rewardXp: 45, rewardStones: 35, rewardItem: "heal_pill" },
  { id: "q_queen_1", npc: "duoshi_master", title: "淨化蜘蛛洞穴", desc: "深入蜘蛛洞穴，擊敗「蜘蛛女王」或累積 3 場秘境勝利。", type: "trialWins", target: 3, rewardXp: 150, rewardStones: 120, rewardItem: "bedsheet_robe" }
];

const RPG_MAPS = {
  duoshi_sect: {
    id: "duoshi_sect",
    name: "多乨宗・宗門廣場",
    theme: "sect",
    spawn: { x: 688, y: 470 },
    buildings: [
      { x: 688, y: 215, w: 240, h: 110, label: "宗門主殿", action: "openSectStoryModal()" },
      { x: 315, y: 255, w: 150, h: 90,  label: "藏經閣", action: "navigate('library')" },
      { x: 1050, y: 245, w: 165, h: 90, label: "功法殿", action: "navigate('custom')" },
      { x: 255, y: 430, w: 150, h: 85,  label: "修煉場", action: "navigate('study')" },
      { x: 240, y: 590, w: 150, h: 80,  label: "靈獸園", action: "navigate('cave')" }
    ],
    portals: [
      { x: 1110, y: 585, targetMap: "bedsheet_sect", tx: 688, ty: 540, label: "前往【被單宗】➔" }
    ],
    npcs: [
      { id: "duoshi_master", x: 688, y: 345, name: "多乨宗宗主" },
      { id: "su_qinghan",    x: 475, y: 410, name: "蘇清寒" },
      { id: "lin_aotian",    x: 880, y: 465, name: "林傲天" },
      { id: "baibao_daoist", x: 1060, y: 385, name: "百寶道人" }
    ],
    chests: [
      { id: "chest_duoshi_1", x: 470, y: 605, stones: 30, item: "heal_pill", label: "山門新手箱" }
    ],
    monsters: []
  },
  bedsheet_sect: {
    id: "bedsheet_sect",
    name: "被單宗・專屬山門",
    theme: "bedsheet",
    spawn: { x: 688, y: 480 },
    buildings: [
      { x: 688, y: 230, w: 220, h: 105, label: "宗門主殿（進入室內）", action: "rpgTeleport('sect_hall_indoor')" },
      { x: 325, y: 320, w: 160, h: 90,  label: "藏經閣（進入室內）", action: "rpgTeleport('library_indoor')" },
      { x: 1045, y: 315, w: 160, h: 90, label: "煉丹房／建設", action: "openSectBuildModal()" },
      { x: 1085, y: 540, w: 165, h: 85, label: "修煉場", action: "navigate('study')" }
    ],
    portals: [
      { x: 190, y: 530, targetMap: "duoshi_sect", tx: 1040, ty: 560, label: "⬅ 返回【多乨宗】" },
      { x: 688, y: 690, targetMap: "adventure_forest", tx: 688, ty: 150, label: "⬇ 進入【新手竹林】" },
      { x: 1215, y: 660, targetMap: "parallel_world", tx: 688, ty: 560, reqRealm: 2, label: "🌌 平行時空（築基期彩蛋）" }
    ],
    npcs: [
      { id: "wang_xiaopang", x: 520, y: 455, name: "王小胖" },
      { id: "su_xiaoyao",    x: 865, y: 455, name: "蘇小藥" }
    ],
    chests: [
      { id: "chest_bedsheet_1", x: 925, y: 605, stones: 40, item: "xp_talisman", label: "祖傳被單箱" }
    ],
    monsters: []
  },
  sect_hall_indoor: {
    id: "sect_hall_indoor",
    name: "被單宗・宗門主殿室內",
    theme: "indoor",
    spawn: { x: 688, y: 520 },
    obstacles: [
      { x1: 0, y1: 0, x2: 1376, y2: 335 },
      { x1: 0, y1: 625, x2: 590, y2: 768 },
      { x1: 785, y1: 625, x2: 1376, y2: 768 }
    ],
    buildings: [
      { x: 688, y: 265, w: 220, h: 95, label: "掌門書案（宗門建設）", action: "openSectBuildModal()" },
      { x: 1125, y: 560, w: 150, h: 85, label: "青銅香爐（上香祈福）", action: "rpgPrayIncense()" }
    ],
    portals: [
      { x: 688, y: 695, targetMap: "bedsheet_sect", tx: 688, ty: 360, label: "⬇ 走出【被單宗廣場】" }
    ],
    npcs: [
      { id: "wang_xiaopang", x: 430, y: 470, name: "王小胖" }
    ],
    chests: [],
    monsters: []
  },
  library_indoor: {
    id: "library_indoor",
    name: "被單宗・藏經閣室內",
    theme: "indoor",
    spawn: { x: 688, y: 500 },
    obstacles: [
      { x1: 0, y1: 0, x2: 1376, y2: 330 },
      { x1: 0, y1: 615, x2: 585, y2: 768 },
      { x1: 790, y1: 615, x2: 1376, y2: 768 },
      { x1: 0, y1: 330, x2: 245, y2: 615 },
      { x1: 1190, y1: 330, x2: 1376, y2: 490 }
    ],
    buildings: [
      { x: 382, y: 275, w: 145, h: 120, kind: "book", verb: "閱讀", label: "系統秘訣（內建單字庫）", action: "navigate('library')" },
      { x: 785, y: 262, w: 155, h: 120, kind: "book", verb: "閱讀", label: "我的秘訣（自創單字本）", action: "navigate('custom')" },
      { x: 1126, y: 290, w: 145, h: 120, kind: "book", verb: "開啟", label: "單字修煉台", action: "navigate('study')" },
      { x: 1252, y: 535, w: 115, h: 90, kind: "rest", verb: "休息", label: "休息一下（靈貓軟墊）", action: "rpgRestInLibrary()" }
    ],
    portals: [
      { x: 688, y: 695, targetMap: "bedsheet_sect", tx: 375, ty: 430, label: "⬇ 走出【被單宗廣場】" }
    ],
    npcs: [
      { id: "su_qinghan", x: 960, y: 475, name: "蘇清寒" }
    ],
    chests: [],
    monsters: []
  },
  adventure_forest: {
    id: "adventure_forest",
    name: "新手竹林・靈獸山脈",
    theme: "forest",
    spawn: { x: 688, y: 170 },
    buildings: [
      { x: 255, y: 230, w: 165, h: 95, label: "靜心修煉亭", action: "navigate('study')" }
    ],
    portals: [
      { x: 688, y: 80,  targetMap: "bedsheet_sect", tx: 688, ty: 610, label: "⬆ 返回【被單宗】" },
      { x: 1235, y: 400, targetMap: "spider_cave", tx: 220, ty: 440, label: "深入【蜘蛛洞穴】➔" }
    ],
    npcs: [],
    chests: [
      { id: "chest_forest_1", x: 350, y: 570, stones: 50, herb: 1, label: "竹林靈草叢" }
    ],
    monsters: [
      { uid: "m_spider_1", id: "spider", x: 560, y: 450, name: "蛛蛛俠" },
      { uid: "m_roach_1",  id: "roach",  x: 960, y: 520, name: "飛天小蟑" }
    ]
  },
  spider_cave: {
    id: "spider_cave",
    name: "蜘蛛洞穴・秘境入口",
    theme: "cave",
    spawn: { x: 240, y: 455 },
    buildings: [
      { x: 720, y: 310, w: 200, h: 110, label: "蜘蛛洞穴深處（秘境挑戰）", action: "navigate('trial')" }
    ],
    portals: [
      { x: 155, y: 635, targetMap: "adventure_forest", tx: 1140, ty: 400, label: "⬅ 返回【新手竹林】" }
    ],
    npcs: [],
    chests: [
      { id: "chest_cave_1", x: 1120, y: 620, stones: 90, item: "jade_pendant", label: "古廟秘寶箱" }
    ],
    monsters: [
      { uid: "m_mosquito_1", id: "mosquito", x: 540, y: 470, name: "吸血蚊蚊" },
      { uid: "m_queen_1",    id: "queen",    x: 1080, y: 470, name: "蜘蛛女王 (Boss)" }
    ]
  },
  parallel_world: {
    id: "parallel_world",
    name: "🌌 平行時空・手繪萌界（築基彩蛋）",
    theme: "parallel",
    reqRealm: 2,
    spawn: { x: 688, y: 540 },
    buildings: [
      { x: 688, y: 240, w: 220, h: 100, label: "時空裂縫祭壇（領取彩蛋）", action: "claimParallelEasterEgg()" }
    ],
    portals: [
      { x: 688, y: 690, targetMap: "bedsheet_sect", tx: 1120, ty: 610, label: "⬇ 返回【原本世界的被單宗】" }
    ],
    npcs: [
      { id: "baibao_daoist", x: 430, y: 430, name: "平行時空・百寶道人" },
      { id: "wang_xiaopang", x: 950, y: 430, name: "平行時空・王小胖" }
    ],
    chests: [
      { id: "chest_parallel_1", x: 688, y: 390, stones: 120, item: "gold_sword", label: "平行時空神秘寶箱" }
    ],
    monsters: []
  }
};

function ensureRpgState() {
  if (!state.rpg) {
    state.rpg = {
      mapId: "duoshi_sect",
      x: 688,
      y: 470,
      dir: 0,
      spiritStones: 50,
      herbs: 2,
      wood: 12,
      kills: 0,
      sectLevel: 1,
      disciples: 2,
      discipleJob: "wood",
      bag: ["heal_pill"],
      equipped: { weapon: null, robe: null, accessory: null },
      quests: { q_duoshi_1: "available", q_qinghan_1: "available", q_wang_1: "available", q_xiaoyao_1: "available", q_queen_1: "available" },
      openedChests: [],
      visitedMaps: ["duoshi_sect"]
    };
  }
  return state.rpg;
}

function getRpgPlayerStats() {
  const rpg = ensureRpgState();
  const realmBonusAtk = (state.user.realmIndex || 0) * 3;
  let atk = 20 + realmBonusAtk;
  let bonusHp = 0;
  Object.values(rpg.equipped || {}).forEach(itemId => {
    const it = RPG_ITEMS[itemId];
    if (it) { atk += (it.atk || 0); bonusHp += (it.hp || 0); }
  });
  return { atk, maxHp: 3 + bonusHp };
}

function getQuestProgress(q) {
  const rpg = ensureRpgState();
  if (q.type === "study") return Math.min(q.target, state.user.totalReviews || 0);
  if (q.type === "mastered") return Math.min(q.target, Object.values(state.mastery).filter(v => v === "familiar").length);
  if (q.type === "kills") return Math.min(q.target, rpg.kills || 0);
  if (q.type === "herb") return Math.min(q.target, rpg.herbs || 0);
  if (q.type === "trialWins") return Math.min(q.target, state.quests.trialWins || 0);
  return 0;
}

// Image cache for instant 60fps Canvas rendering
window._rpgImgCache = window._rpgImgCache || {};
function _getCachedImg(src) {
  if (!src) return null;
  if (!window._rpgImgCache[src]) {
    const im = new Image();
    im.src = src;
    window._rpgImgCache[src] = im;
  }
  return window._rpgImgCache[src];
}

// Full-body transparent PNG cutout renderer (feet aligned to ground, NO circular clip or frame!)
function _getCutoutImg(key, fallbackSrc) {
  const src = (typeof CUTOUT_ASSETS !== "undefined" && CUTOUT_ASSETS[key]) ? CUTOUT_ASSETS[key] : fallbackSrc;
  return _getCachedImg(src);
}

function _drawStandingCutout(ctx, img, cx, footY, targetH, opts = {}) {
  if (!img || !img.complete || img.naturalWidth === 0) return;
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const drawH = targetH;
  const drawW = Math.min(targetH * 1.35, Math.max(targetH * 0.52, targetH * aspect));

  ctx.save();
  // Soft natural ground shadow right under the character's feet
  const shadowScale = opts.bobY ? Math.max(0.75, 1 + opts.bobY * 0.025) : 1;
  ctx.fillStyle = "rgba(18, 34, 24, 0.30)";
  ctx.beginPath();
  ctx.ellipse(cx, footY + 1, drawW * 0.34 * shadowScale, Math.max(5, drawH * 0.095) * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anchor transform at feet (cx, footY) for natural breathing, walking hop & sway
  ctx.translate(cx, footY + (opts.bobY || 0));
  if (opts.tilt) ctx.rotate(opts.tilt);
  const breath = opts.breath || 0;
  const sx = (opts.flipX ? -1 : 1) * (1 - breath * 0.018);
  const sy = 1 + breath * 0.026;
  ctx.scale(sx, sy);

  if (opts.hitFlash) ctx.filter = "brightness(2.1)";
  if (opts.defeated) {
    ctx.rotate(0.42);
    ctx.globalAlpha = 0.45;
  }

  ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
  ctx.restore();
}

window._rpgKeys = window._rpgKeys || {};
window._rpgPadDir = { dx: 0, dy: 0 };
window._rpgRaf = null;
window._rpgCam = { x: 0, y: 0, follow: true };
window._rpgDrag = null;
window._rpgWalkTick = 0;
window._rpgHitBoxes = [];
window._rpgParticles = Array.from({ length: 28 }, () => ({
  x: Math.random() * RPG_WORLD_W,
  y: Math.random() * RPG_WORLD_H,
  vx: 14 + Math.random() * 18,
  vy: 16 + Math.random() * 24,
  r: 2.5 + Math.random() * 3.5,
  phase: Math.random() * Math.PI * 2
}));

if (!window._rpgKeyBound) {
  window._rpgKeyBound = true;
  window.addEventListener("keydown", e => {
    if (state.page !== "hall" || document.querySelector("#modalOverlay:not(.hidden)")) return;
    const k = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
      window._rpgKeys[k] = true;
      window._rpgCam.follow = true;
      e.preventDefault();
    } else if (k === " " || k === "e" || k === "enter") {
      e.preventDefault();
      rpgInteract();
    }
  });
  window.addEventListener("keyup", e => {
    window._rpgKeys[e.key.toLowerCase()] = false;
  });
  window.addEventListener("blur", () => {
    window._rpgKeys = {};
    window._rpgPadDir = { dx: 0, dy: 0 };
  });
}

window._rpgDust = window._rpgDust || [];
window._rpgHoverTarget = null;

function rpgRestInLibrary() {
  const rpg = ensureRpgState();
  const maxHp = getPlayerMaxHp ? getPlayerMaxHp() : 5;
  rpg.hp = maxHp;
  saveState();
  SoundEngine.xp();
  showToast("😴 在藏經閣軟墊小憩片刻，靈氣與體力完全恢復！", "gold");
  render();
}

function rpgPadMove(dx, dy) {
  window._rpgPadDir = { dx, dy };
  if (dx !== 0 || dy !== 0) window._rpgCam.follow = true;
}

function stopRpgLoop() {
  if (window._rpgRaf) { cancelAnimationFrame(window._rpgRaf); window._rpgRaf = null; }
}

function destroyPhaserRpg() { stopRpgLoop(); }
function destroyPhaserBattle() {
  if (window._battleRaf) { cancelAnimationFrame(window._battleRaf); window._battleRaf = null; }
}

function rpgTeleport(mapId) {
  const m = RPG_MAPS[mapId];
  if (!m) return;
  if (m.reqRealm && (state.user.realmIndex || 0) < m.reqRealm) {
    SoundEngine.click();
    const curR = REALMS[state.user.realmIndex || 0]?.name || "小廢材";
    showToast(`🔒 達到【築基期】後解鎖彩蛋小世界「平行時空」！目前境界：${curR}`, "plum");
    return;
  }
  const rpg = ensureRpgState();
  SoundEngine.flip();
  rpg.mapId = mapId;
  rpg.x = m.spawn.x;
  rpg.y = m.spawn.y;
  window._rpgCam.follow = true;
  if (!rpg.visitedMaps.includes(mapId)) rpg.visitedMaps.push(mapId);
  rpg.playedDramas = rpg.playedDramas || {};
  saveState();
  if (mapId === "bedsheet_sect" && !rpg.playedDramas.bedsheet_open && typeof startIntroStory === "function") {
    rpg.playedDramas.bedsheet_open = true;
    saveState();
    showToast(`抵達【${m.name}】・播放開宗短劇！`, "gold");
    startIntroStory(1, 3, 4);
    return;
  }
  showToast(`抵達【${m.name}】`);
  render();
}

function startPhaserRpgWorld() { startRpgWorld(); }

function startRpgWorld() {
  stopRpgLoop();
  const canvas = document.getElementById("rpgWorldCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  // Bind mouse & touch drag camera panning + direct click on plaques/NPCs/portals
  if (!canvas._boundRpgPointer) {
    canvas._boundRpgPointer = true;
    const getCanvasPos = (ev) => {
      const rect = canvas.getBoundingClientRect();
      const pt = ev.touches && ev.touches[0] ? ev.touches[0] : (ev.changedTouches && ev.changedTouches[0] ? ev.changedTouches[0] : ev);
      const scale = Math.max(rect.width / RPG_WORLD_W, rect.height / RPG_WORLD_H);
      const drawW = RPG_WORLD_W * scale;
      const drawH = RPG_WORLD_H * scale;
      const offsetX = (rect.width - drawW) / 2;
      const offsetY = (rect.height - drawH) / 2;
      return {
        x: (pt.clientX - rect.left - offsetX) / scale,
        y: (pt.clientY - rect.top - offsetY) / scale
      };
    };
    const findHitboxAt = (wx, wy) => {
      for (let i = window._rpgHitBoxes.length - 1; i >= 0; i--) {
        const hb = window._rpgHitBoxes[i];
        if (wx >= hb.x1 && wx <= hb.x2 && wy >= hb.y1 && wy <= hb.y2) return hb;
      }
      return null;
    };
    const onDown = (ev) => {
      if (document.querySelector("#modalOverlay:not(.hidden)")) return;
      const p = getCanvasPos(ev);
      window._rpgDrag = { sx: p.x, sy: p.y, cx: window._rpgCam.x, cy: window._rpgCam.y, moved: false };
    };
    const onMove = (ev) => {
      if (document.querySelector("#modalOverlay:not(.hidden)")) return;
      const p = getCanvasPos(ev);
      if (window._rpgDrag) {
        const dx = p.x - window._rpgDrag.sx;
        const dy = p.y - window._rpgDrag.sy;
        if (Math.hypot(dx, dy) > 8) {
          window._rpgDrag.moved = true;
          window._rpgCam.follow = false;
          window._rpgCam.x = Math.max(-120, Math.min(120, window._rpgDrag.cx - dx));
          window._rpgCam.y = Math.max(-80, Math.min(80, window._rpgDrag.cy - dy));
        }
      } else {
        const hb = findHitboxAt(p.x + window._rpgCam.x, p.y + window._rpgCam.y);
        window._rpgHoverTarget = hb ? hb.target : null;
        canvas.style.cursor = hb ? "pointer" : "grab";
      }
    };
    const onUp = (ev) => {
      if (!window._rpgDrag) return;
      const wasDrag = window._rpgDrag.moved;
      const endPos = getCanvasPos(ev);
      window._rpgDrag = null;
      if (!wasDrag) {
        const hb = findHitboxAt(endPos.x + window._rpgCam.x, endPos.y + window._rpgCam.y);
        if (hb) {
          _executeRpgTarget(hb.target);
          return;
        }
      }
    };
    canvas.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    canvas.addEventListener("touchstart", onDown, { passive: true });
    canvas.addEventListener("touchmove", onMove, { passive: true });
    canvas.addEventListener("touchend", onUp);
  }

  const rpg = ensureRpgState();
  const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
  if (typeof SoundEngine !== "undefined" && SoundEngine.playBgm) {
    SoundEngine.playBgm(map.theme === "indoor" ? "indoor" : map.theme === "cave" ? "battle" : "sect");
  }

  window._rpgLastTime = performance.now();
  function loop(now) {
    if (state.page !== "hall" || !document.getElementById("rpgWorldCanvas")) {
      window._rpgRaf = null;
      return;
    }
    const dt = Math.min(0.05, (now - window._rpgLastTime) / 1000);
    window._rpgLastTime = now;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const bw = Math.round(rect.width * dpr);
      const bh = Math.round(rect.height * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
    }
    _updateRpgWorld(dt, now, canvas);
    _renderRpgWorld(ctx, canvas, now);
    window._rpgRaf = requestAnimationFrame(loop);
  }
  window._rpgRaf = requestAnimationFrame(loop);
}

function _isBlocked(map, px, py) {
  if (px < 56 || px > RPG_WORLD_W - 56 || py < 80 || py > RPG_WORLD_H - 44) return true;
  if (map.obstacles) {
    for (const o of map.obstacles) {
      if (px > o.x1 && px < o.x2 && py > o.y1 && py < o.y2) return true;
    }
  }
  for (const b of map.buildings) {
    if (b.kind === "book" || b.kind === "rest") continue; // allow walking right up to books & cushion
    const x1 = b.x - b.w * 0.42, x2 = b.x + b.w * 0.42;
    const y1 = b.y - b.h * 0.42, y2 = b.y + b.h * 0.35;
    if (px > x1 && px < x2 && py > y1 && py < y2) return true;
  }
  return false;
}

window._rpgNpcState = window._rpgNpcState || {};
function _getNpcRuntime(map, n) {
  const key = `${map.id}:${n.id}`;
  let st = window._rpgNpcState[key];
  if (!st) {
    st = {
      x: n.x, y: n.y, homeX: n.x, homeY: n.y,
      tx: n.x, ty: n.y,
      wait: 1.2 + Math.random() * 2.5,
      flipX: false, walking: false, walkTick: 0
    };
    window._rpgNpcState[key] = st;
  }
  return st;
}
function _updateNpcs(map, rpg, dt) {
  for (const n of map.npcs) {
    const st = _getNpcRuntime(map, n);
    const distToPlayer = Math.hypot(rpg.x - st.x, rpg.y - st.y);
    if (distToPlayer < 105) {
      st.walking = false;
      st.flipX = rpg.x < st.x;
      continue;
    }
    if (st.wait > 0) {
      st.wait -= dt;
      st.walking = false;
      if (st.wait <= 0) {
        for (let tries = 0; tries < 6; tries++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 22 + Math.random() * 44;
          const cx = st.homeX + Math.cos(ang) * rad;
          const cy = st.homeY + Math.sin(ang) * rad;
          if (!_isBlocked(map, cx, cy)) {
            st.tx = cx; st.ty = cy;
            break;
          }
        }
      }
    } else {
      const dx = st.tx - st.x;
      const dy = st.ty - st.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) {
        st.walking = false;
        st.wait = 2.4 + Math.random() * 3.2;
      } else {
        const sp = 42 * dt;
        const nx = st.x + (dx / d) * sp;
        const ny = st.y + (dy / d) * sp;
        if (!_isBlocked(map, nx, ny)) {
          st.x = nx; st.y = ny;
          st.flipX = dx < -1;
          st.walking = true;
          st.walkTick += dt * 7;
        } else {
          st.walking = false;
          st.wait = 1.8 + Math.random() * 2.0;
        }
      }
    }
  }
}

function _updateRpgWorld(dt, now, canvas) {
  if (document.querySelector("#modalOverlay:not(.hidden)")) {
    window._rpgKeys = {};
    window._rpgPadDir = { dx: 0, dy: 0 };
    window._rpgWalkTick = 0;
    return;
  }
  const rpg = ensureRpgState();
  const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
  if (rpg.x < 40 || rpg.x > RPG_WORLD_W) { rpg.x = map.spawn.x; rpg.y = map.spawn.y; }

  let dx = window._rpgPadDir.dx || 0;
  let dy = window._rpgPadDir.dy || 0;
  if (window._rpgKeys["a"] || window._rpgKeys["arrowleft"]) dx -= 1;
  if (window._rpgKeys["d"] || window._rpgKeys["arrowright"]) dx += 1;
  if (window._rpgKeys["w"] || window._rpgKeys["arrowup"]) dy -= 1;
  if (window._rpgKeys["s"] || window._rpgKeys["arrowdown"]) dy += 1;

  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    if (Math.abs(dx) > Math.abs(dy)) rpg.dir = dx < 0 ? 1 : 2;
    else rpg.dir = dy < 0 ? 3 : 0;

    const speed = 250 * dt;
    const nx = rpg.x + dx * speed;
    const ny = rpg.y + dy * speed;
    const prevX = rpg.x, prevY = rpg.y;
    if (!_isBlocked(map, nx, rpg.y)) rpg.x = nx;
    if (!_isBlocked(map, rpg.x, ny)) rpg.y = ny;
    const actuallyMoved = Math.hypot(rpg.x - prevX, rpg.y - prevY) > 0.2;
    if (actuallyMoved) {
      window._rpgWalkTick += dt * 9;
      if (Math.random() < 0.28) {
        window._rpgDust.push({
          x: rpg.x + (Math.random() - 0.5) * 18,
          y: rpg.y + 2 + (Math.random() - 0.5) * 6,
          r: 3 + Math.random() * 3.5,
          life: 1.0
        });
      }
    } else {
      window._rpgWalkTick = 0;
    }
  } else {
    window._rpgWalkTick = 0;
  }
  for (let i = window._rpgDust.length - 1; i >= 0; i--) {
    window._rpgDust[i].life -= dt * 2.4;
    window._rpgDust[i].y -= dt * 10;
    if (window._rpgDust[i].life <= 0) window._rpgDust.splice(i, 1);
  }

  _updateNpcs(map, rpg, dt);

  if (window._rpgCam.follow) {
    window._rpgCam.x += (0 - window._rpgCam.x) * 0.12;
    window._rpgCam.y += (0 - window._rpgCam.y) * 0.12;
  }

  const target = _findNearestInteractable(map, rpg, now);
  window._rpgNearestTarget = target;
  const promptEl = document.getElementById("rpgInteractPrompt");
  if (promptEl) {
    if (target) {
      promptEl.textContent = `按下 E 鍵或點擊・${target.prompt}`;
      promptEl.classList.remove("hidden");
    } else {
      promptEl.classList.add("hidden");
    }
  }
}

function _findNearestInteractable(map, rpg, now) {
  let best = null, bestDist = 115;
  for (const p of map.portals) {
    const d = Math.hypot(rpg.x - p.x, rpg.y - p.y);
    if (d < bestDist) { bestDist = d; best = { type: "portal", data: p, prompt: p.label }; }
  }
  for (const n of map.npcs) {
    const st = _getNpcRuntime(map, n);
    const d = Math.hypot(rpg.x - st.x, rpg.y - st.y);
    if (d < bestDist) { bestDist = d; best = { type: "npc", data: n, prompt: `與 ${n.name} 對話` }; }
  }
  for (const m of map.monsters) {
    const mx = m.x + Math.sin(now / 700 + m.x) * 26;
    const d = Math.hypot(rpg.x - mx, rpg.y - m.y);
    if (d < bestDist) { bestDist = d; best = { type: "monster", data: m, prompt: `⚔️ 迎戰 ${m.name}` }; }
  }
  for (const c of map.chests) {
    if ((rpg.openedChests || []).includes(c.id)) continue;
    const d = Math.hypot(rpg.x - c.x, rpg.y - c.y);
    if (d < bestDist) { bestDist = d; best = { type: "chest", data: c, prompt: `開啟／採集 ${c.label}` }; }
  }
  for (const b of map.buildings) {
    const anchorY = b.kind === "book" ? b.y + 88 : (b.y + b.h * 0.55);
    const maxR = b.kind === "book" || b.kind === "rest" ? 145 : 120;
    const d = Math.hypot(rpg.x - b.x, rpg.y - anchorY);
    if (d < maxR && d < bestDist + 35) {
      bestDist = d;
      const verb = b.verb || "進入";
      best = { type: "building", data: b, prompt: `${verb} ${b.label}`, wx: b.x, wy: b.y - 26 };
    }
  }
  return best;
}

function rpgInteract() {
  const rpg = ensureRpgState();
  const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
  const target = _findNearestInteractable(map, rpg, performance.now());
  if (!target) {
    showToast("請移動到建築、NPC、寶箱旁，或直接用滑鼠點擊地圖上的牌匾與角色！");
    return;
  }
  _executeRpgTarget(target);
}

function _executeRpgTarget(target) {
  window._rpgKeys = {};
  window._rpgPadDir = { dx: 0, dy: 0 };
  const rpg = ensureRpgState();
  if (target.type === "portal") {
    rpgTeleport(target.data.targetMap);
  } else if (target.type === "npc") {
    openNpcDialogue(target.data.id);
  } else if (target.type === "building") {
    SoundEngine.click();
    eval(target.data.action);
  } else if (target.type === "monster") {
    SoundEngine.dramaSting();
    startTrialBattle(target.data.id);
  } else if (target.type === "chest") {
    SoundEngine.xp();
    const c = target.data;
    if ((rpg.openedChests || []).includes(c.id)) return;
    rpg.openedChests.push(c.id);
    rpg.spiritStones = (rpg.spiritStones || 0) + (c.stones || 0);
    if (c.herb) rpg.herbs = (rpg.herbs || 0) + c.herb;
    if (c.item) rpg.bag.push(c.item);
    saveState();
    const itemLabel = c.item && RPG_ITEMS[c.item] ? ` + ${RPG_ITEMS[c.item].icon} ${RPG_ITEMS[c.item].name}` : "";
    const herbLabel = c.herb ? ` + 🌿 靈草x${c.herb}` : "";
    showToast(`✨ 開啟 ${c.label}：靈石 +${c.stones}${herbLabel}${itemLabel}`, "gold");
  }
}

function _renderRpgWorld(ctx, canvas, now) {
  const rpg = ensureRpgState();
  const u = state.user;
  const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
  const isParallel = map.id === "parallel_world";
  const sectLv = Math.max(1, Math.min(4, rpg.sectLevel || 1));

  const bgSrc = map.id === "bedsheet_sect" ? ASSETS[`mapBedsheetLv${sectLv}`]
    : map.id === "sect_hall_indoor" ? ASSETS.mapHallIndoor
    : map.id === "library_indoor" ? ASSETS.mapLibraryIndoor
    : map.id === "adventure_forest" ? ASSETS.mapForest
    : map.id === "spider_cave" ? ASSETS.mapCave
    : isParallel ? ASSETS.mapBedsheetLv2
    : ASSETS.mapDuoshi;
  const bgImg = _getCachedImg(bgSrc);

  window._rpgHitBoxes = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.save();
  const viewScale = Math.max(canvas.width / RPG_WORLD_W, canvas.height / RPG_WORLD_H);
  const viewOx = (canvas.width - RPG_WORLD_W * viewScale) / 2;
  const viewOy = (canvas.height - RPG_WORLD_H * viewScale) / 2;
  ctx.setTransform(
    viewScale, 0, 0, viewScale,
    viewOx - Math.round(window._rpgCam.x) * viewScale,
    viewOy - Math.round(window._rpgCam.y) * viewScale
  );

  // 1. Full-opacity Official Hand-Painted Map (ZERO green boxes!)
  ctx.fillStyle = "#1B3326";
  ctx.fillRect(0, 0, RPG_WORLD_W, RPG_WORLD_H);
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    if (isParallel) ctx.filter = "hue-rotate(38deg) saturate(1.15)";
    ctx.drawImage(bgImg, 0, 0, RPG_WORLD_W, RPG_WORLD_H);
    ctx.filter = "none";
  }

  // 2. Pond water ripples on Beidan Sect
  if (map.id === "bedsheet_sect") {
    for (const [rx, ry, off] of [[1065, 225, 0], [1120, 200, 0.4], [1030, 255, 0.7]]) {
      const t = ((now / 2200) + off) % 1;
      ctx.strokeStyle = `rgba(220, 248, 240, ${(1 - t) * 0.7})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 14 + t * 28, 6 + t * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 3. Clickable Building Scroll Plaques & Interactive Library Books
  for (const b of map.buildings) {
    const isNear = window._rpgNearestTarget && window._rpgNearestTarget.data === b;
    const isHover = window._rpgHoverTarget && window._rpgHoverTarget.data === b;
    const px = b.x;
    const py = b.kind === "book" ? b.y + 66 : (b.y + b.h * 0.48);
    const pw = Math.max(122, b.label.length * 13.5);
    const ph = 28;

    // Gentle glowing aura ring on interactive library books or hovered/nearby buildings
    if (b.kind === "book" || isNear || isHover) {
      const pulse = 0.35 + Math.sin(now / 320) * 0.2;
      ctx.save();
      ctx.strokeStyle = isNear || isHover ? `rgba(232, 198, 112, ${0.85})` : `rgba(130, 212, 255, ${pulse})`;
      ctx.lineWidth = isNear || isHover ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + (b.kind === "book" ? 26 : 10), b.w * 0.42, b.h * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = (isNear || isHover) ? "rgba(255, 250, 232, 0.98)" : "rgba(250, 246, 238, 0.94)";
    ctx.strokeStyle = (isNear || isHover) ? "#C6993A" : "#8C6429";
    ctx.lineWidth = (isNear || isHover) ? 2.6 : 2;
    ctx.beginPath();
    ctx.roundRect(px - pw / 2, py - ph / 2, pw, ph, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1C3B2B";
    ctx.font = "bold 12px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label, px, py + 4);

    // Floating "[E] 閱讀..." prompt bubble right above the object when player walks near!
    if (isNear) {
      const verb = b.verb || "進入";
      const hint = `按下 E 鍵${verb} / 點擊開啟`;
      const hw = Math.max(136, hint.length * 11.5);
      const hy = b.y - 36 + Math.sin(now / 220) * 3;
      ctx.fillStyle = "rgba(28, 59, 43, 0.94)";
      ctx.strokeStyle = "#E8C670";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(px - hw / 2, hy - 14, hw, 24, 12);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FAF6EE";
      ctx.font = "bold 11px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
      ctx.fillText(hint, px, hy + 2);
    }

    const verb = b.verb || "進入";
    window._rpgHitBoxes.push({
      x1: Math.min(px - pw / 2, b.x - b.w / 2) - 14,
      y1: b.y - b.h / 2 - 14,
      x2: Math.max(px + pw / 2, b.x + b.w / 2) + 14,
      y2: py + ph / 2 + 14,
      target: { type: "building", data: b, prompt: `${verb} ${b.label}` }
    });
  }

  // 4. Clickable Portals
  for (const p of map.portals) {
    const isLocked = p.reqRealm && (u.realmIndex || 0) < p.reqRealm;
    const pulse = 20 + Math.sin(now / 260) * 4;
    const col = p.targetMap === "parallel_world" ? "168, 85, 247" : "232, 198, 112";
    ctx.fillStyle = `rgba(${col}, 0.28)`;
    ctx.beginPath(); ctx.arc(p.x, p.y, pulse + 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(${col}, 0.95)`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2); ctx.stroke();
    const lbl = isLocked ? `🔒 ${p.label}` : p.label;
    const lw = Math.max(110, lbl.length * 12);
    ctx.fillStyle = "rgba(19, 40, 29, 0.88)";
    ctx.beginPath(); ctx.roundRect(p.x - lw / 2, p.y - 44, lw, 22, 6); ctx.fill();
    ctx.fillStyle = "#FAF6EE";
    ctx.font = "bold 11px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(lbl, p.x, p.y - 29);
    window._rpgHitBoxes.push({
      x1: p.x - lw / 2, y1: p.y - 46, x2: p.x + lw / 2, y2: p.y + 28,
      target: { type: "portal", data: p, prompt: p.label }
    });
  }

  // 5. Clickable Chests
  for (const c of map.chests) {
    if ((rpg.openedChests || []).includes(c.id)) continue;
    const bob = Math.sin(now / 360) * 4;
    ctx.font = "28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(c.herb ? "🌿" : "🎁", c.x, c.y + bob);
    ctx.fillStyle = "rgba(19, 40, 29, 0.84)";
    ctx.beginPath(); ctx.roundRect(c.x - 42, c.y - 36, 84, 18, 5); ctx.fill();
    ctx.fillStyle = "#FAF6EE";
    ctx.font = "bold 10px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
    ctx.fillText(c.label, c.x, c.y - 24);
    window._rpgHitBoxes.push({
      x1: c.x - 42, y1: c.y - 36, x2: c.x + 42, y2: c.y + 22,
      target: { type: "chest", data: c, prompt: `開啟 ${c.label}` }
    });
  }

  // 6. Y-Sorted Entities (NPCs, Monsters, Pet, Player Hero)
  const entities = [];
  const idleFrame = Math.floor(now / 380) % 2 === 0 ? 0 : 2;

  for (const n of map.npcs) {
    const npcObj = (typeof NPCS !== "undefined" ? NPCS : []).find(x => x.id === n.id);
    const st = _getNpcRuntime(map, n);
    entities.push({
      y: st.y,
      draw: () => {
        const npcWave = Math.sin(st.walkTick * Math.PI * 0.7);
        if (isParallel) {
          drawRpgSprite(ctx, `npc_${n.id}`, st.flipX ? 1 : 0, st.walking ? Math.floor(st.walkTick) % 4 : idleFrame, st.x - 36, st.y - 62, 72);
        } else {
          _drawStandingCutout(ctx, _getCutoutImg(`npc_${n.id}`, npcObj?.img), st.x, st.y + 4, 86, {
            bobY: st.walking ? -Math.abs(npcWave) * 5.5 : 0,
            breath: st.walking ? (Math.abs(npcWave) * 1.2 - 0.5) : Math.sin(now / 460 + n.x),
            tilt: st.walking ? npcWave * 0.06 : Math.sin(now / 920 + n.x) * 0.02,
            flipX: st.flipX
          });
        }
        const npcLabelY = isParallel ? st.y - 76 : st.y - 104;
        ctx.fillStyle = "rgba(19, 40, 29, 0.86)";
        ctx.beginPath(); ctx.roundRect(st.x - 44, npcLabelY, 88, 20, 6); ctx.fill();
        ctx.fillStyle = "#FAF6EE"; ctx.font = "bold 11.5px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(n.name, st.x, npcLabelY + 14);
        const hasQ = RPG_QUEST_DEFS.some(q => q.npc === n.id && (rpg.quests[q.id] === "available" || (rpg.quests[q.id] === "active" && getQuestProgress(q) >= q.target)));
        if (hasQ) {
          ctx.fillStyle = "#E8C670";
          ctx.beginPath(); ctx.arc(st.x + 38, npcLabelY + 2 + Math.sin(now / 200) * 3, 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#13281D"; ctx.font = "bold 12px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
          ctx.fillText("!", st.x + 38, npcLabelY + 6 + Math.sin(now / 200) * 3);
        }
        window._rpgHitBoxes.push({
          x1: st.x - 44, y1: npcLabelY, x2: st.x + 44, y2: st.y + 12,
          target: { type: "npc", data: n, prompt: `與 ${n.name} 對話` }
        });
      }
    });
  }

  for (const m of map.monsters) {
    const monObj = (typeof MONSTERS !== "undefined" ? MONSTERS : []).find(x => x.id === m.id);
    const mx = m.x + Math.sin(now / 700 + m.x) * 26;
    entities.push({
      y: m.y,
      draw: () => {
        const monFlip = Math.cos(now / 700 + m.x) < 0;
        _drawStandingCutout(ctx, _getCutoutImg(`mon_${m.id}`, monObj?.img), mx, m.y + 4, 84, {
          bobY: -Math.abs(Math.sin(now / 280)) * 5,
          breath: Math.sin(now / 320),
          flipX: monFlip
        });
        ctx.fillStyle = "rgba(107, 82, 110, 0.90)";
        ctx.beginPath(); ctx.roundRect(mx - 46, m.y - 102, 92, 20, 6); ctx.fill();
        ctx.fillStyle = "#FAF6EE"; ctx.font = "bold 11.5px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(m.name, mx, m.y - 88);
        window._rpgHitBoxes.push({
          x1: mx - 44, y1: m.y - 102, x2: mx + 44, y2: m.y + 12,
          target: { type: "monster", data: m, prompt: `⚔️ 迎戰 ${m.name}` }
        });
      }
    });
  }

  // Pet & Player
  const petObj = (typeof PETS !== "undefined" ? PETS : []).find(x => x.id === u.petId) || PETS[0];
  const heroBreed = getBreed(u.charId, u.breedId);
  const walking = window._rpgWalkTick > 0;
  const heroFrame = walking ? Math.floor(window._rpgWalkTick) % 4 : idleFrame;
  const petOff = [{ x: 0, y: -52 }, { x: 56, y: 4 }, { x: -56, y: 4 }, { x: 0, y: 52 }][rpg.dir] || { x: 0, y: -52 };

  const heroCutoutKey = `${u.charId === "dog" ? "dog" : "cat"}_${heroBreed?.id || (u.charId === "dog" ? "shiba" : "orange")}`;
  const petCutoutKey = `pet_${u.petId || "turtle"}`;

  entities.push({
    y: rpg.y + petOff.y,
    draw: () => {
      if (isParallel) {
        drawRpgSprite(ctx, petCutoutKey, rpg.dir, heroFrame, rpg.x + petOff.x - 26, rpg.y + petOff.y - 46, 54);
      } else {
        _drawStandingCutout(ctx, _getCutoutImg(petCutoutKey, petObj?.img), rpg.x + petOff.x, rpg.y + petOff.y + 4, 60, {
          bobY: walking ? -Math.abs(Math.sin(now / 95)) * 6 : 0,
          breath: walking ? 0 : Math.sin(now / 380),
          tilt: walking ? Math.sin(now / 95) * 0.08 : 0,
          flipX: rpg.dir === 1
        });
      }
    }
  });

  // Soft Fantasy Life i footstep dust puffs
  for (const d of window._rpgDust) {
    ctx.fillStyle = `rgba(250, 246, 238, ${d.life * 0.55})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r * (1.3 - d.life * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }

  entities.push({
    y: rpg.y,
    draw: () => {
      if (isParallel) {
        drawRpgSprite(ctx, `breed_${u.breedId || "orange"}`, rpg.dir, heroFrame, rpg.x - 38, rpg.y - 64, 76);
      } else {
        // True 4-beat RPG walk cycle (Contact-Left -> Passing -> Contact-Right -> Passing)
        let dirKey = heroCutoutKey;
        let flipX = false;
        const cycle = Math.floor(window._rpgWalkTick * 1.45) % 4;
        const strideWave = Math.sin(window._rpgWalkTick * Math.PI * 0.72);
        const stepHop = walking ? -Math.abs(strideWave) * 9.5 : 0;
        // Squash slightly on foot-plant, stretch slightly at stride apex
        const walkSquash = walking ? (Math.abs(strideWave) * 1.6 - 0.65) : Math.sin(now / 420);
        let walkTilt = walking ? strideWave * 0.085 : 0;

        if (rpg.dir === 3 && CUTOUT_ASSETS[`${heroCutoutKey}_back`]) {
          // Walking UP: alternate left/right lifted paw cleanly
          dirKey = `${heroCutoutKey}_back`;
          flipX = walking && (cycle === 1 || cycle === 2);
        } else if ((rpg.dir === 1 || rpg.dir === 2) && CUTOUT_ASSETS[`${heroCutoutKey}_side`]) {
          // Walking LEFT/RIGHT: alternate Passing (feet together) <-> Extended Stride A/B!
          flipX = rpg.dir === 1;
          if (!walking) {
            dirKey = heroCutoutKey;
          } else if (cycle === 0) {
            dirKey = `${heroCutoutKey}_side`;
          } else if (cycle === 2 && CUTOUT_ASSETS[`${heroCutoutKey}_side2`]) {
            dirKey = `${heroCutoutKey}_side2`;
          } else {
            dirKey = heroCutoutKey;
          }
          if (walking) walkTilt = (rpg.dir === 1 ? -0.05 : 0.05) + strideWave * 0.055;
        } else {
          // Walking DOWN: 4-beat left-paw-up -> neutral -> right-paw-up -> neutral
          if (walking && CUTOUT_ASSETS[`${heroCutoutKey}_walk`]) {
            if (cycle === 1) { dirKey = `${heroCutoutKey}_walk`; flipX = false; }
            else if (cycle === 3) { dirKey = `${heroCutoutKey}_walk`; flipX = true; }
          } else if (walking) {
            flipX = (cycle === 1 || cycle === 2);
          }
        }
        _drawStandingCutout(ctx, _getCutoutImg(dirKey, heroBreed?.img), rpg.x, rpg.y + 4, 92, {
          bobY: stepHop,
          breath: walkSquash,
          tilt: walkTilt,
          flipX
        });
      }
      const heroLabelY = isParallel ? rpg.y - 82 : rpg.y - 110;
      ctx.fillStyle = "rgba(19, 40, 29, 0.88)";
      ctx.beginPath(); ctx.roundRect(rpg.x - 46, heroLabelY, 92, 20, 6); ctx.fill();
      ctx.fillStyle = "#E8C670"; ctx.font = "bold 11.5px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif"; ctx.textAlign = "center";
      ctx.fillText(u.daoTitle || "宗主", rpg.x, heroLabelY + 14);
    }
  });

  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();

  // 7. Ambient Sakura Petals / Fireflies / Butterflies
  if (map.theme !== "indoor") {
    for (const p of window._rpgParticles) {
      p.x += p.vx * 0.016;
      p.y += (map.theme === "cave" ? -p.vy * 0.5 : p.vy) * 0.016;
      if (p.y > RPG_WORLD_H + 10) { p.y = -10; p.x = Math.random() * RPG_WORLD_W; }
      if (p.y < -10) { p.y = RPG_WORLD_H + 10; p.x = Math.random() * RPG_WORLD_W; }
      if (p.x > RPG_WORLD_W + 10) p.x = -10;
      ctx.fillStyle = map.theme === "cave" || isParallel
        ? `rgba(217, 255, 112, ${0.45 + Math.sin(now / 300 + p.phase) * 0.35})`
        : "rgba(255, 183, 197, 0.82)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.65, now / 600 + p.phase, 0, Math.PI * 2);
      ctx.fill();
    }
    if (map.theme !== "cave") {
      ctx.font = "15px sans-serif";
      ctx.fillText("🦋", 340 + Math.sin(now / 1200) * 65, 410 + Math.cos(now / 900) * 28);
      ctx.fillText("🦋", 960 + Math.cos(now / 1100) * 70, 350 + Math.sin(now / 850) * 25);
    }
  }

  ctx.restore();
}

// 60fps Canvas Battle Scene (Instant-loading, zero Phaser CDN failures!)
function startPhaserBattleScene() {
  const mount = document.getElementById("phaserBattleMount");
  if (!mount) return;
  if (!mount.querySelector("canvas")) {
    mount.innerHTML = `<canvas id="rpgBattleCanvas" width="820" height="250" class="w-full h-full block"></canvas>`;
  }
  const c = document.getElementById("rpgBattleCanvas");
  if (!c) return;
  const ctx = c.getContext("2d");
  if (typeof SoundEngine !== "undefined" && SoundEngine.playBgm) SoundEngine.playBgm("battle");

  const t = state.trial;
  const u = state.user;
  const monster = MONSTERS.find(m => m.id === t.monsterId) || MONSTERS[0];
  const bgImg = _getCachedImg(ASSETS.trialBg);
  const heroImg = _getCachedImg(getBreed(u.charId, u.breedId).img);
  const petImg = _getCachedImg((PETS.find(p => p.id === u.petId) || PETS[0]).img);
  const monImg = _getCachedImg(monster.img);

  window._battleAnim = window._battleAnim || { mode: "idle", t: 0 };
  window._phaserBattleScene = {
    playHeroAttack(skillId) { window._battleAnim = { mode: "hero", skillId, t: 1 }; },
    playBossAttack() { window._battleAnim = { mode: "boss", t: 1 }; },
    playBossDefeat() { window._battleAnim = { mode: "defeat", t: 1 }; }
  };

  if (window._battleRaf) cancelAnimationFrame(window._battleRaf);
  function drawBattle(now) {
    if (!document.getElementById("rpgBattleCanvas")) { window._battleRaf = null; return; }
    ctx.clearRect(0, 0, c.width, c.height);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, 0, 0, c.width, c.height);
    }
    ctx.fillStyle = "rgba(18, 30, 24, 0.28)";
    ctx.fillRect(0, 0, c.width, c.height);

    const anim = window._battleAnim;
    let heroX = 215, bossX = 615, heroHit = false, bossHit = false;
    if (anim.mode === "hero" && anim.t > 0) {
      const dash = Math.sin(anim.t * Math.PI);
      heroX = 215 + dash * 260;
      bossHit = anim.t < 0.65 && anim.t > 0.2;
      anim.t = Math.max(0, anim.t - 0.045);
    } else if (anim.mode === "boss" && anim.t > 0) {
      const dash = Math.sin(anim.t * Math.PI);
      bossX = 615 - dash * 260;
      heroHit = anim.t < 0.65 && anim.t > 0.2;
      anim.t = Math.max(0, anim.t - 0.045);
    }

    _drawStandingCutout(ctx, petImg, 112, 214, 74, { breath: Math.sin(now / 340) });
    _drawStandingCutout(ctx, heroImg, heroX, 216, 128, { breath: Math.sin(now / 380), hitFlash: heroHit });
    _drawStandingCutout(ctx, monImg, bossX, 216, 132, { breath: Math.sin(now / 420), hitFlash: bossHit, defeated: state.trial.bossHp === 0 });

    if (bossHit) {
      ctx.fillStyle = "rgba(232, 198, 112, 0.9)";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(anim.skillId === "pet" ? "💦✨" : "⚔️💥", bossX, 110);
    }
    window._battleRaf = requestAnimationFrame(drawBattle);
  }
  window._battleRaf = requestAnimationFrame(drawBattle);
}

// =========================================================================
// NPC DIALOGUE, SHOP, BAG, SECT BUILDING & AUDIO SETTINGS MODALS
// =========================================================================
function openNpcDialogue(npcId) {
  SoundEngine.click();
  const npc = NPCS.find(n => n.id === npcId) || NPCS[0];
  const rpg = ensureRpgState();
  const npcQuests = RPG_QUEST_DEFS.filter(q => q.npc === npcId);

  let extraButtons = "";
  if (npcId === "duoshi_master") {
    const tokenBtnLabel = rpg.tokenAwarded ? "🎬 重溫宗主令牌授印小短劇" : "🏅 領取被單宗宗主令牌（播放授印小短劇）";
    extraButtons += `<button onclick="closeModal(); playTokenAwardDrama();" class="px-4 py-2 rounded-xl jade-plaque-gold text-xs font-black">${tokenBtnLabel}</button>`;
  } else if (npcId === "baibao_daoist") {
    extraButtons += `<button onclick="closeModal(); openRpgShopModal();" class="px-4 py-2 rounded-xl jade-plaque-gold text-xs font-black">🛒 開啟百寶商店</button>`;
  } else if (npcId === "wang_xiaopang") {
    extraButtons += `<button onclick="closeModal(); openSectBuildModal();" class="px-4 py-2 rounded-xl jade-plaque-gold text-xs font-black">🏯 被單宗建設與弟子</button>`;
  } else if (npcId === "lin_aotian") {
    extraButtons += `<button onclick="closeModal(); startTrialBattle('roach');" class="px-4 py-2 rounded-xl bg-plum text-cream text-xs font-bold">⚔️ 切磋單字對決</button>`;
  } else if (npcId === "su_xiaoyao") {
    extraButtons += `<button onclick="rpgBrewPill()" class="px-4 py-2 rounded-xl jade-plaque-btn text-xs font-bold">⚗️ 煉製回春靈丹 (消耗1靈草)</button>`;
  }

  openModal(`
    <div class="text-left space-y-4">
      <div class="flex items-center gap-3.5 border-b border-gold/30 pb-3">
        <img src="${npc.img}" alt="${npc.name}" class="w-16 h-16 rounded-2xl object-cover border-2 border-gold shadow-md bg-beige shrink-0" />
        <div>
          <div class="text-xs font-bold text-bamboo">${npc.sect}・${npc.tag}</div>
          <h3 class="font-xianxia text-xl font-black text-ink">${npc.name}</h3>
        </div>
      </div>
      <p class="text-sm text-ink leading-relaxed bg-beige/75 p-3.5 rounded-xl border border-gold/25">${npc.desc}</p>
      ${npcQuests.length ? `
        <div class="space-y-2">
          <div class="text-xs font-bold text-ink">📜 宗門委託任務</div>
          ${npcQuests.map(q => {
            const st = rpg.quests[q.id] || "available";
            const prog = getQuestProgress(q);
            const canTurnIn = st === "active" && prog >= q.target;
            return `
              <div class="p-3 rounded-xl bg-cream border border-gold/30 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="font-bold text-xs text-ink">${q.title}</div>
                  <div class="text-[11px] text-charcoal/75">${q.desc} (${prog}/${q.target})</div>
                </div>
                ${st === "done"
                  ? `<span class="text-xs font-bold text-bamboo shrink-0">✓ 已完成</span>`
                  : canTurnIn
                    ? `<button onclick="turnInRpgQuest('${q.id}')" class="px-3 py-1.5 rounded-lg jade-plaque-gold text-xs font-black shrink-0">領獎</button>`
                    : st === "active"
                      ? `<span class="text-xs font-bold text-bronze shrink-0">進行中</span>`
                      : `<button onclick="acceptRpgQuest('${q.id}')" class="px-3 py-1.5 rounded-lg jade-plaque-btn text-xs font-bold shrink-0">接取</button>`
                }
              </div>
            `;
          }).join("")}
        </div>
      ` : ""}
      <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
        ${extraButtons}
        <button onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold border border-gold/35">告辭</button>
      </div>
    </div>
  `);
}

function acceptRpgQuest(qid) {
  SoundEngine.click();
  ensureRpgState().quests[qid] = "active";
  saveState();
  showToast("📜 已接取宗門任務！");
  closeModal();
}

function turnInRpgQuest(qid) {
  const q = RPG_QUEST_DEFS.find(x => x.id === qid);
  const rpg = ensureRpgState();
  if (!q) return;
  rpg.quests[qid] = "done";
  rpg.spiritStones = (rpg.spiritStones || 0) + (q.rewardStones || 0);
  if (q.rewardItem) rpg.bag.push(q.rewardItem);
  addXp(q.rewardXp || 40, `完成任務《${q.title}》`);
  SoundEngine.breakthrough();
  saveState();
  showToast(`🎉 任務完成！+${q.rewardXp} 修為、+${q.rewardStones} 靈石`, "gold");
  closeModal();
  render();
}

function rpgBrewPill() {
  const rpg = ensureRpgState();
  if ((rpg.herbs || 0) < 1) return showToast("靈草不足！請前往【新手竹林】採集靈草", "plum");
  rpg.herbs -= 1;
  rpg.bag.push("heal_pill");
  SoundEngine.xp();
  saveState();
  showToast("⚗️ 成功煉製 1 顆「回春靈丹」！（這次沒炸爐！）", "gold");
  closeModal();
}

function rpgPrayIncense() {
  SoundEngine.xp();
  addXp(10, "在被單宗主殿香爐前虔誠祈福");
  state.user.sectStability = Math.min(100, (state.user.sectStability ?? 82) + 5);
  saveState();
  showToast("🪔 香煙裊裊！修為 +10、宗門穩定度 +5", "gold");
}

function claimParallelEasterEgg() {
  const rpg = ensureRpgState();
  SoundEngine.breakthrough();
  if (rpg.parallelClaimed) {
    showToast("🌌 歡迎再次造訪平行時空！在這裡大家都會變成可愛的四方向手繪小精靈喔！");
    return;
  }
  rpg.parallelClaimed = true;
  rpg.spiritStones = (rpg.spiritStones || 0) + 100;
  addXp(80, "發現築基期彩蛋【平行時空・手繪萌界】");
  saveState();
  try { confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 }, colors: ["#C6993A", "#A855F7", "#4F7D5A"] }); } catch (e) {}
  showToast("🌌 恭喜解鎖平行時空彩蛋！獲得 +80 修為與 +100 靈石！", "gold");
}

function openRpgShopModal() {
  SoundEngine.click();
  const rpg = ensureRpgState();
  openModal(`
    <div class="text-left space-y-4 max-h-[75vh] overflow-y-auto pr-1">
      <div class="flex items-center justify-between border-b border-gold/30 pb-2.5">
        <h3 class="font-xianxia text-xl font-black text-ink">🎒 百寶道人・靈石商鋪</h3>
        <span class="px-3 py-1 rounded-full bg-ink text-gold-light text-xs font-bold">💎 靈石：${rpg.spiritStones || 0}</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        ${Object.values(RPG_ITEMS).map(it => `
          <div class="p-3 rounded-xl bg-cream border border-gold/30 flex items-center justify-between gap-2">
            <div>
              <div class="font-bold text-xs text-ink">${it.icon} ${it.name}</div>
              <div class="text-[11px] text-charcoal/75 mt-0.5">${it.desc}</div>
            </div>
            <button onclick="buyRpgItem('${it.id}')" class="px-3 py-1.5 rounded-lg jade-plaque-gold text-[11px] font-black shrink-0">💎 ${it.price}</button>
          </div>
        `).join("")}
      </div>
      <div class="text-right"><button onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">關閉</button></div>
    </div>
  `);
}

function buyRpgItem(itemId) {
  const it = RPG_ITEMS[itemId];
  const rpg = ensureRpgState();
  if (!it) return;
  if ((rpg.spiritStones || 0) < it.price) return showToast("靈石不足！去多背單字或打怪賺靈石吧！", "plum");
  rpg.spiritStones -= it.price;
  rpg.bag.push(itemId);
  SoundEngine.xp();
  saveState();
  showToast(`已購買 ${it.icon} ${it.name}！`, "gold");
  openRpgShopModal();
  render();
}

function openRpgBagModal() {
  SoundEngine.click();
  const rpg = ensureRpgState();
  const stats = getRpgPlayerStats();
  openModal(`
    <div class="text-left space-y-4 max-h-[75vh] overflow-y-auto pr-1">
      <div class="flex items-center justify-between border-b border-gold/30 pb-2.5">
        <h3 class="font-xianxia text-xl font-black text-ink">🎒 宗主行囊與裝備</h3>
        <span class="text-xs font-bold text-bamboo">⚔️ 攻擊：${stats.atk} ・ ❤️ 上限：${stats.maxHp}</span>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center">
        ${[["weapon","武器"],["robe","道袍"],["accessory","法寶"]].map(([slot, label]) => {
          const eq = RPG_ITEMS[rpg.equipped[slot]];
          return `<div class="p-2.5 rounded-xl bg-beige border border-gold/30"><div class="text-[10px] text-charcoal/65">${label}</div><div class="text-xs font-bold text-ink mt-0.5">${eq ? `${eq.icon} ${eq.name}` : "未裝備"}</div></div>`;
        }).join("")}
      </div>
      <div class="text-xs font-bold text-ink">道具列表 (💎 靈石 ${rpg.spiritStones || 0} ・ 🪵 木材 ${rpg.wood ?? 12} ・ 🌿 靈草 ${rpg.herbs || 0})</div>
      ${rpg.bag.length === 0 ? `<div class="text-xs text-charcoal/65 py-4 text-center">行囊空空如也，去百寶閣逛逛或開啟寶箱吧！</div>` : `
        <div class="space-y-2">
          ${rpg.bag.map((itemId, idx) => {
            const it = RPG_ITEMS[itemId];
            if (!it) return "";
            const isEq = rpg.equipped[it.slot] === itemId;
            return `
              <div class="p-2.5 rounded-xl bg-cream border border-gold/25 flex items-center justify-between gap-2">
                <div>
                  <div class="font-bold text-xs text-ink">${it.icon} ${it.name}</div>
                  <div class="text-[11px] text-charcoal/70">${it.desc}</div>
                </div>
                <button onclick="useOrEquipRpgItem(${idx})" class="px-3 py-1 rounded-lg ${isEq ? "bg-jade text-bamboo" : "jade-plaque-btn"} text-[11px] font-bold shrink-0">
                  ${it.slot === "consumable" ? "使用" : isEq ? "已裝備" : "裝備"}
                </button>
              </div>
            `;
          }).join("")}
        </div>
      `}
      <div class="text-right"><button onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">關閉</button></div>
    </div>
  `);
}

function useOrEquipRpgItem(bagIdx) {
  const rpg = ensureRpgState();
  const itemId = rpg.bag[bagIdx];
  const it = RPG_ITEMS[itemId];
  if (!it) return;
  if (it.slot === "consumable") {
    rpg.bag.splice(bagIdx, 1);
    if (it.xp) addXp(it.xp, `使用 ${it.name}`);
    if (it.heal) showToast(`💊 服用 ${it.name}，精神百倍！`, "gold");
  } else {
    rpg.equipped[it.slot] = itemId;
    SoundEngine.click();
    showToast(`⚔️ 已裝備 ${it.name}！`, "gold");
  }
  saveState();
  openRpgBagModal();
  render();
}

function openSectBuildModal() {
  SoundEngine.click();
  const rpg = ensureRpgState();
  const lvl = rpg.sectLevel || 1;
  const stageNames = ["", "Lv.1 破舊山村基地", "Lv.2 貓爪庭園山門", "Lv.3 仙境主殿大宗", "Lv.4 雲端仙境一流大宗"];
  const curStage = stageNames[Math.min(4, lvl)];
  const nextStage = lvl < 4 ? stageNames[lvl + 1] : "已達最高雲端仙境外觀！";
  const stoneCost = lvl * 60;
  const woodCost = lvl * 10;
  const recCost = 40;
  const job = rpg.discipleJob || "wood";
  openModal(`
    <div class="text-left space-y-3.5 max-h-[78vh] overflow-y-auto pr-1">
      <div class="border-b border-gold/30 pb-2.5">
        <h3 class="font-xianxia text-xl font-black text-ink">🏯 被單宗・宗門建設與經營</h3>
        <p class="text-xs text-bamboo font-bold mt-0.5">目前外觀：${curStage} ・ 弟子 ${rpg.disciples || 2} 人 ・ 穩定度 ${state.user.sectStability ?? 82}/100</p>
        <p class="text-[11px] text-charcoal/75 mt-0.5">資源：💎 靈石 ${rpg.spiritStones || 0} ・ 🪵 木材 ${rpg.wood ?? 12} ・ 🌿 靈草 ${rpg.herbs || 0}</p>
      </div>
      <div class="p-3 rounded-xl bg-beige/85 border border-gold/40 flex items-center justify-between gap-3">
        <div>
          <div class="font-bold text-xs text-ink">修復升級宗門（${lvl < 4 ? `解鎖：${nextStage}` : "已滿級"}）</div>
          <div class="text-[11px] text-charcoal/70 mt-0.5">升級後「被單宗」大地圖建築外觀會立即華麗蛻變！</div>
        </div>
        ${lvl < 4 ? `<button onclick="upgradeBedsheetSect(${stoneCost}, ${woodCost})" class="px-3 py-2 rounded-xl jade-plaque-gold text-[11px] font-black shrink-0">💎${stoneCost} 🪵${woodCost}</button>` : `<span class="text-xs font-bold text-bamboo shrink-0">✨ 已滿級</span>`}
      </div>
      <div class="p-3 rounded-xl bg-cream border border-gold/30 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-xs text-ink">👥 安排門下弟子工作（目前 ${rpg.disciples || 2} 人）</span>
          <button onclick="recruitBedsheetDisciple(${recCost})" class="px-2.5 py-1 rounded-lg jade-plaque-btn text-[11px] font-bold">招募 +1 (💎${recCost})</button>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          ${[["wood","🪵 伐木修繕 (+木材)"],["herb","🌿 靈田採藥 (+靈草)"],["study","📚 藏經整理 (+修為)"],["patrol","🛡️ 山門巡邏 (+穩定度)"]].map(([k, lbl]) => `
            <button onclick="setDiscipleJob('${k}')" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${job === k ? "bg-ink text-gold-light border-gold" : "bg-beige text-ink border-gold/25"}">${lbl}</button>
          `).join("")}
        </div>
        <button onclick="collectDiscipleYield()" class="w-full py-2 rounded-xl jade-plaque-gold text-xs font-black">📦 收取弟子今日產出</button>
      </div>
      <div class="text-right"><button onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">關閉</button></div>
    </div>
  `);
}

function setDiscipleJob(job) { SoundEngine.click(); ensureRpgState().discipleJob = job; saveState(); openSectBuildModal(); }
function collectDiscipleYield() {
  const rpg = ensureRpgState();
  const d = rpg.disciples || 2;
  const job = rpg.discipleJob || "wood";
  SoundEngine.xp();
  if (job === "wood") { rpg.wood = (rpg.wood ?? 12) + d * 4; showToast(`🪵 弟子伐木歸來，獲得木材 +${d * 4}！`, "gold"); }
  else if (job === "herb") { rpg.herbs = (rpg.herbs || 0) + d; showToast(`🌿 弟子靈田採收，獲得靈草 +${d}！`, "gold"); }
  else if (job === "study") { addXp(d * 8, "弟子整理藏經閣心得"); showToast(`📚 弟子獻上單字筆記，修為 +${d * 8}！`, "gold"); }
  else { state.user.sectStability = Math.min(100, (state.user.sectStability ?? 82) + d * 5); showToast(`🛡️ 弟子巡邏驅趕妖獸，宗門穩定度 +${d * 5}！`, "gold"); }
  saveState(); openSectBuildModal();
}
function upgradeBedsheetSect(stoneCost, woodCost) {
  const rpg = ensureRpgState();
  if ((rpg.spiritStones || 0) < stoneCost || (rpg.wood ?? 12) < woodCost) return showToast(`資源不足！需要 💎${stoneCost} 靈石與 🪵${woodCost} 木材`, "plum");
  rpg.spiritStones -= stoneCost; rpg.wood = (rpg.wood ?? 12) - woodCost; rpg.sectLevel = (rpg.sectLevel || 1) + 1;
  state.user.sectStability = Math.min(100, (state.user.sectStability ?? 82) + 20);
  SoundEngine.breakthrough();
  try { confetti({ particleCount: 90, spread: 80, origin: { y: 0.55 }, colors: ["#C6993A", "#E8C670", "#4F7D5A"] }); } catch (e) {}
  saveState(); showToast(`🏯 被單宗華麗升級至 Lv.${rpg.sectLevel}！宗門外觀已蛻變！`, "gold");
  closeModal(); render();
}
function recruitBedsheetDisciple(cost) {
  const rpg = ensureRpgState();
  if ((rpg.spiritStones || 0) < cost) return showToast("靈石不足！", "plum");
  rpg.spiritStones -= cost; rpg.disciples = (rpg.disciples || 2) + 1;
  SoundEngine.xp(); saveState(); showToast(`🎉 成功招募新弟子！目前共有 ${rpg.disciples} 位弟子！`, "gold");
  openSectBuildModal(); render();
}

function openAudioSettingsModal() {
  SoundEngine.click();
  const vol = Math.round((state.audioVolume ?? 0.65) * 100);
  const bgmOn = state.bgmEnabled !== false;
  const sfxOn = !state.muted;
  openModal(`
    <div class="text-left space-y-4">
      <h3 class="font-xianxia text-xl font-black text-ink border-b border-gold/30 pb-2">⚙️ 宗門音效與背景音樂設定</h3>
      <div class="space-y-3">
        <div class="flex items-center justify-between p-3 rounded-xl bg-beige/80 border border-gold/30">
          <span class="text-sm font-bold text-ink">🎵 國風背景音樂 (BGM)</span>
          <button onclick="toggleBgmEnabled()" class="px-4 py-1.5 rounded-xl text-xs font-bold ${bgmOn ? "jade-plaque-gold text-ink-deep" : "bg-cream text-charcoal/60 border"}">${bgmOn ? "開啟中" : "已關閉"}</button>
        </div>
        <div class="flex items-center justify-between p-3 rounded-xl bg-beige/80 border border-gold/30">
          <span class="text-sm font-bold text-ink">🔔 互動與戰鬥音效 (SFX)</span>
          <button onclick="toggleMute(); openAudioSettingsModal();" class="px-4 py-1.5 rounded-xl text-xs font-bold ${sfxOn ? "jade-plaque-gold text-ink-deep" : "bg-cream text-charcoal/60 border"}">${sfxOn ? "開啟中" : "已靜音"}</button>
        </div>
        <div class="p-3 rounded-xl bg-beige/80 border border-gold/30">
          <div class="flex justify-between text-xs font-bold text-ink mb-1.5"><span>🔊 主音量大小</span><span id="volPctLbl">${vol}%</span></div>
          <input type="range" min="0" max="100" value="${vol}" oninput="setAudioVolume(this.value)" class="w-full accent-[#4F7D5A]" />
        </div>
      </div>
      <div class="text-right"><button onclick="closeModal()" class="px-4 py-2 rounded-xl jade-plaque-btn text-xs font-bold">完成</button></div>
    </div>
  `);
}

function openRpgQuestModal() {
  SoundEngine.click();
  const rpg = ensureRpgState();
  openModal(`
    <div class="text-left space-y-3 max-h-[75vh] overflow-y-auto pr-1">
      <h3 class="font-xianxia text-xl font-black text-ink border-b border-gold/30 pb-2">📜 宗門冒險任務誌</h3>
      ${RPG_QUEST_DEFS.map(q => {
        const st = rpg.quests[q.id] || "available";
        const prog = getQuestProgress(q);
        return `
          <div class="p-3 rounded-xl bg-cream border border-gold/30 flex items-center justify-between gap-2">
            <div>
              <div class="font-bold text-xs text-ink">${q.title}</div>
              <div class="text-[11px] text-charcoal/70">${q.desc} (${prog}/${q.target})</div>
              <div class="text-[10px] text-bamboo font-bold mt-0.5">獎勵：+${q.rewardXp} 修為、+${q.rewardStones} 靈石${q.rewardItem ? `、${RPG_ITEMS[q.rewardItem].name}` : ""}</div>
            </div>
            <span class="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${st === "done" ? "bg-jade text-bamboo" : st === "active" ? "bg-gold/25 text-ink" : "bg-beige text-charcoal/60"}">
              ${st === "done" ? "已完成" : st === "active" ? (prog >= q.target ? "可回報NPC" : "進行中") : "未接取"}
            </span>
          </div>
        `;
      }).join("")}
      <div class="text-right"><button onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">關閉</button></div>
    </div>
  `);
}


function playTokenAwardDrama() {
  const rpg = ensureRpgState();
  if (!rpg.tokenAwarded) {
    rpg.tokenAwarded = true;
    rpg.spiritStones = (rpg.spiritStones || 0) + 30;
    saveState();
    showToast("🏅 獲賜【被單宗宗主令牌】！靈石 +30，開始播放授印小短劇！", "gold");
  }
  if (typeof startIntroStory === "function") {
    startIntroStory(1, 1, 2);
  }
}
