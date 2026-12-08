// =========================================================================
// 2D TOP-DOWN RPG WORLD ENGINE (4 Connected Maps, NPCs, Quests, Gear, Shop)
// =========================================================================
const RPG_TILE = 40;
const RPG_W = 24;
const RPG_H = 16;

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
  { id: "q_queen_1", npc: "duoshi_master", title: "淨化蜘蛛洞穴", desc: "深入東方蜘蛛洞穴，擊敗「蜘蛛女王」或累積 3 場秘境勝利。", type: "trialWins", target: 3, rewardXp: 150, rewardStones: 120, rewardItem: "bedsheet_robe" }
];

const RPG_MAPS = {
  duoshi_sect: {
    id: "duoshi_sect",
    name: "多乨宗・宗門廣場",
    theme: "sect",
    spawn: { x: 11, y: 12 },
    buildings: [
      { x: 9, y: 2, w: 6, h: 4, label: "多乨宗主殿", color: "#2D5940", roof: "#C6993A" },
      { x: 2, y: 3, w: 4, h: 3, label: "修煉石台", color: "#3B6650", roof: "#6B9B76", action: "navigate('study')" },
      { x: 18, y: 3, w: 4, h: 3, label: "百寶閣", color: "#6E5327", roof: "#C6993A", action: "openRpgShopModal()" }
    ],
    portals: [
      { x: 22, y: 8, targetMap: "bedsheet_sect", tx: 2, ty: 8, label: "前往【被單宗】➔" }
    ],
    npcs: [
      { id: "duoshi_master", x: 12, y: 7, name: "多乨宗宗主" },
      { id: "su_qinghan", x: 5, y: 8, name: "蘇清寒" },
      { id: "lin_aotian", x: 15, y: 10, name: "林傲天" },
      { id: "baibao_daoist", x: 19, y: 7, name: "百寶道人" }
    ],
    chests: [
      { id: "chest_duoshi_1", x: 3, y: 13, stones: 30, item: "heal_pill", label: "山門新手箱" }
    ],
    monsters: []
  },
  bedsheet_sect: {
    id: "bedsheet_sect",
    name: "被單宗・專屬山門",
    theme: "bedsheet",
    spawn: { x: 2, y: 8 },
    buildings: [
      { x: 3, y: 2, w: 5, h: 4, label: "萬語天書・藏經閣", color: "#234B36", roof: "#C6993A", action: "navigate('library')" },
      { x: 10, y: 2, w: 4, h: 4, label: "功法殿", color: "#3B5342", roof: "#B58632", action: "navigate('custom')" },
      { x: 16, y: 2, w: 5, h: 4, label: "專屬洞府・靈獸園", color: "#52422E", roof: "#84A98C", action: "navigate('cave')" }
    ],
    portals: [
      { x: 1, y: 8, targetMap: "duoshi_sect", tx: 21, ty: 8, label: "⬅ 返回【多乨宗】" },
      { x: 12, y: 14, targetMap: "adventure_forest", tx: 12, ty: 2, label: "⬇ 進入【新手竹林】" },
      { x: 12, y: 5, targetMap: "sect_hall_indoor", tx: 12, ty: 12, label: "🏛️ 進入【宗門主殿室內】" },
      { x: 5, y: 6, targetMap: "library_indoor", tx: 12, ty: 12, label: "📚 進入【藏經閣室內】" }
    ],
    npcs: [
      { id: "wang_xiaopang", x: 9, y: 8, name: "王小胖" },
      { id: "su_xiaoyao", x: 15, y: 8, name: "蘇小藥" }
    ],
    chests: [
      { id: "chest_bedsheet_1", x: 20, y: 12, stones: 40, item: "xp_talisman", label: "祖傳被單箱" }
    ],
    monsters: []
  },
  adventure_forest: {
    id: "adventure_forest",
    name: "新手竹林・靈獸山脈",
    theme: "forest",
    spawn: { x: 12, y: 2 },
    buildings: [
      { x: 3, y: 3, w: 4, h: 3, label: "靜心修煉亭", color: "#2E5A40", roof: "#6B9B76", action: "navigate('study')" }
    ],
    portals: [
      { x: 12, y: 1, targetMap: "bedsheet_sect", tx: 12, ty: 13, label: "⬆ 返回【被單宗】" },
      { x: 22, y: 8, targetMap: "spider_cave", tx: 2, ty: 8, label: "深入【蜘蛛洞穴】➔" }
    ],
    npcs: [],
    chests: [
      { id: "chest_forest_1", x: 4, y: 12, stones: 50, herb: 1, label: "竹林靈草叢" }
    ],
    monsters: [
      { uid: "m_spider_1", id: "spider", x: 10, y: 9, name: "蛛蛛俠" },
      { uid: "m_roach_1", id: "roach", x: 17, y: 11, name: "飛天小蟑" }
    ]
  },
  spider_cave: {
    id: "spider_cave",
    name: "蜘蛛洞穴・荒廢古廟",
    theme: "cave",
    spawn: { x: 2, y: 8 },
    buildings: [
      { x: 16, y: 2, w: 5, h: 4, label: "荒廢古廟祭壇", color: "#3F2B47", roof: "#9C7A3C" }
    ],
    portals: [
      { x: 1, y: 8, targetMap: "adventure_forest", tx: 21, ty: 8, label: "⬅ 返回【新手竹林】" }
    ],
    npcs: [],
    chests: [
      { id: "chest_cave_1", x: 20, y: 13, stones: 90, item: "jade_pendant", label: "古廟秘寶箱" }
    ],
    monsters: [
      { uid: "m_mosquito_1", id: "mosquito", x: 11, y: 7, name: "吸血蚊蚊" },
      { uid: "m_queen_1", id: "queen", x: 18, y: 9, name: "蜘蛛女王 (Boss)" }
    ]
  },
  sect_hall_indoor: {
    id: "sect_hall_indoor",
    name: "被單宗・宗門主殿室內",
    theme: "indoor",
    spawn: { x: 12, y: 12 },
    buildings: [
      { x: 9, y: 3, w: 6, h: 3, label: "掌門書案（宗門建設）", color: "#52422E", roof: "#C6993A", action: "openSectBuildModal()" },
      { x: 18, y: 10, w: 4, h: 3, label: "青銅香爐（祈福）", color: "#3B5342", roof: "#C6993A", action: "rpgPrayIncense()" }
    ],
    portals: [
      { x: 12, y: 14, targetMap: "bedsheet_sect", tx: 12, ty: 7, label: "⬇ 走出【被單宗廣場】" }
    ],
    npcs: [
      { id: "wang_xiaopang", x: 7, y: 9, name: "王小胖" }
    ],
    chests: [],
    monsters: []
  },
  library_indoor: {
    id: "library_indoor",
    name: "被單宗・藏經閣室內",
    theme: "indoor",
    spawn: { x: 12, y: 12 },
    buildings: [
      { x: 4, y: 4, w: 4, h: 3, label: "系統秘訣（內建題庫）", color: "#234B36", roof: "#C6993A", action: "navigate('library')" },
      { x: 10, y: 4, w: 4, h: 3, label: "我的秘訣（自創功法）", color: "#3B5342", roof: "#E8C670", action: "navigate('custom')" },
      { x: 16, y: 4, w: 4, h: 3, label: "單字修煉台", color: "#2E5A40", roof: "#6B9B76", action: "navigate('study')" }
    ],
    portals: [
      { x: 12, y: 14, targetMap: "bedsheet_sect", tx: 6, ty: 8, label: "⬇ 走出【被單宗廣場】" }
    ],
    npcs: [
      { id: "su_qinghan", x: 17, y: 10, name: "蘇清寒" }
    ],
    chests: [],
    monsters: []
  }
};

function ensureRpgState() {
  if (!state.rpg) {
    state.rpg = {
      mapId: "duoshi_sect",
      x: 11 * RPG_TILE,
      y: 12 * RPG_TILE,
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

window._rpgKeys = window._rpgKeys || {};
window._rpgPadDir = { dx: 0, dy: 0 };
window._rpgRaf = null;
window._rpgLastTime = 0;
window._rpgWalkTick = 0;

if (!window._rpgKeyBound) {
  window._rpgKeyBound = true;
  window.addEventListener("keydown", e => {
    if (state.page !== "hall" || document.querySelector("#modalOverlay:not(.hidden)")) return;
    const k = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
      window._rpgKeys[k] = true;
      e.preventDefault();
    } else if (k === " " || k === "e" || k === "enter") {
      e.preventDefault();
      rpgInteract();
    }
  });
  window.addEventListener("keyup", e => {
    window._rpgKeys[e.key.toLowerCase()] = false;
  });
}

function rpgPadMove(dx, dy) {
  window._rpgPadDir = { dx, dy };
}

function stopRpgLoop() {
  if (window._rpgRaf) { cancelAnimationFrame(window._rpgRaf); window._rpgRaf = null; }
}

function rpgTeleport(mapId) {
  const m = RPG_MAPS[mapId];
  if (!m) return;
  const rpg = ensureRpgState();
  SoundEngine.flip();
  rpg.mapId = mapId;
  rpg.x = m.spawn.x * RPG_TILE;
  rpg.y = m.spawn.y * RPG_TILE;
  if (!rpg.visitedMaps.includes(mapId)) rpg.visitedMaps.push(mapId);
  saveState();
  render();
}

function startRpgWorld() {
  stopRpgLoop();
  const canvas = document.getElementById("rpgWorldCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  window._rpgLastTime = performance.now();

  function loop(now) {
    if (state.page !== "hall" || !document.getElementById("rpgWorldCanvas")) {
      window._rpgRaf = null;
      return;
    }
    const dt = Math.min(0.05, (now - window._rpgLastTime) / 1000);
    window._rpgLastTime = now;
    _updateRpgWorld(dt, now);
    _renderRpgWorld(ctx, canvas, now);
    window._rpgRaf = requestAnimationFrame(loop);
  }
  window._rpgRaf = requestAnimationFrame(loop);
}

function _isBlocked(map, px, py) {
  const margin = 6;
  const x1 = px + margin, x2 = px + RPG_TILE - margin;
  const y1 = py + 12, y2 = py + RPG_TILE - 4;
  if (x1 < RPG_TILE || x2 > (RPG_W - 1) * RPG_TILE || y1 < RPG_TILE || y2 > (RPG_H - 1) * RPG_TILE) return true;
  for (const b of map.buildings) {
    const bx1 = b.x * RPG_TILE, by1 = b.y * RPG_TILE;
    const bx2 = (b.x + b.w) * RPG_TILE, by2 = (b.y + b.h) * RPG_TILE - 6;
    if (x2 > bx1 && x1 < bx2 && y2 > by1 && y1 < by2) return true;
  }
  return false;
}

function _updateRpgWorld(dt, now) {
  const rpg = ensureRpgState();
  const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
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

    const speed = 155 * dt;
    const nx = rpg.x + dx * speed;
    const ny = rpg.y + dy * speed;
    if (!_isBlocked(map, nx, rpg.y)) rpg.x = nx;
    if (!_isBlocked(map, rpg.x, ny)) rpg.y = ny;
    window._rpgWalkTick += dt * 8;
  } else {
    window._rpgWalkTick = 0;
  }

  // Update nearby interactable prompt
  const target = _findNearestInteractable(map, rpg);
  const promptEl = document.getElementById("rpgInteractPrompt");
  if (promptEl) {
    if (target) {
      promptEl.textContent = `[E / 空白鍵] ${target.prompt}`;
      promptEl.classList.remove("hidden");
    } else {
      promptEl.classList.add("hidden");
    }
  }
}

function _findNearestInteractable(map, rpg) {
  const cx = rpg.x + RPG_TILE / 2;
  const cy = rpg.y + RPG_TILE / 2;
  let best = null, bestDist = 66;

  for (const p of map.portals) {
    const d = Math.hypot(cx - (p.x * RPG_TILE + 20), cy - (p.y * RPG_TILE + 20));
    if (d < bestDist) { bestDist = d; best = { type: "portal", data: p, prompt: p.label }; }
  }
  for (const n of map.npcs) {
    const d = Math.hypot(cx - (n.x * RPG_TILE + 20), cy - (n.y * RPG_TILE + 20));
    if (d < bestDist) { bestDist = d; best = { type: "npc", data: n, prompt: `與 ${n.name} 對話` }; }
  }
  for (const m of map.monsters) {
    const mx = m.x * RPG_TILE + 20 + Math.sin(performance.now() / 700 + m.x) * 14;
    const my = m.y * RPG_TILE + 20;
    const d = Math.hypot(cx - mx, cy - my);
    if (d < bestDist) { bestDist = d; best = { type: "monster", data: m, prompt: `⚔️ 迎戰 ${m.name}` }; }
  }
  for (const c of map.chests) {
    if ((rpg.openedChests || []).includes(c.id)) continue;
    const d = Math.hypot(cx - (c.x * RPG_TILE + 20), cy - (c.y * RPG_TILE + 20));
    if (d < bestDist) { bestDist = d; best = { type: "chest", data: c, prompt: `開啟／採集 ${c.label}` }; }
  }
  for (const b of map.buildings) {
    if (!b.action) continue;
    const doorX = (b.x + b.w / 2) * RPG_TILE;
    const doorY = (b.y + b.h) * RPG_TILE + 12;
    const d = Math.hypot(cx - doorX, cy - doorY);
    if (d < 56) { bestDist = d; best = { type: "building", data: b, prompt: `進入 ${b.label}` }; }
  }
  return best;
}

function rpgInteract() {
  const rpg = ensureRpgState();
  const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
  const target = _findNearestInteractable(map, rpg);
  if (!target) {
    showToast("附近沒有可互動的對象，請移動到 NPC、建築門口或傳送陣旁！");
    return;
  }
  window._rpgKeys = {};
  window._rpgPadDir = { dx: 0, dy: 0 };

  if (target.type === "portal") {
    SoundEngine.flip();
    rpg.mapId = target.data.targetMap;
    rpg.x = target.data.tx * RPG_TILE;
    rpg.y = target.data.ty * RPG_TILE;
    if (!rpg.visitedMaps.includes(rpg.mapId)) rpg.visitedMaps.push(rpg.mapId);
    saveState();
    showToast(`抵達【${RPG_MAPS[rpg.mapId].name}】`);
    render();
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
  const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
  const vw = canvas.width;
  const vh = canvas.height;
  const worldW = RPG_W * RPG_TILE;
  const worldH = RPG_H * RPG_TILE;

  const camX = Math.max(0, Math.min(worldW - vw, rpg.x + 20 - vw / 2));
  const camY = Math.max(0, Math.min(worldH - vh, rpg.y + 20 - vh / 2));

  ctx.clearRect(0, 0, vw, vh);
  ctx.save();
  ctx.translate(-Math.round(camX), -Math.round(camY));

  // Painted Xianxia Scene Backdrop + Smooth Stone Pathways
  const bgKey = map.theme === "cave" ? "trialBg" : map.theme === "forest" ? "caveBg" : map.theme === "bedsheet" ? "sectCityBg" : "heroBg";
  if (!window._rpgBgImgs) window._rpgBgImgs = {};
  if (!window._rpgBgImgs[bgKey]) {
    const bi = new Image();
    bi.src = ASSETS[bgKey] || ASSETS.sectCityBg;
    window._rpgBgImgs[bgKey] = bi;
  }
  const bgImg = window._rpgBgImgs[bgKey];
  ctx.fillStyle = map.theme === "cave" ? "#1E1826" : "#243D2D";
  ctx.fillRect(0, 0, worldW, worldH);
  if (bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.58;
    ctx.drawImage(bgImg, 0, 0, worldW, worldH);
    ctx.restore();
  }
  // Soft stone roads & courtyard border
  ctx.fillStyle = map.theme === "cave" ? "rgba(75, 62, 92, 0.72)" : "rgba(235, 224, 198, 0.78)";
  ctx.fillRect(RPG_TILE, 7 * RPG_TILE, worldW - RPG_TILE * 2, 3 * RPG_TILE);
  ctx.fillRect(11 * RPG_TILE, RPG_TILE, 3 * RPG_TILE, worldH - RPG_TILE * 2);
  // Subtle bamboo/jade border frame
  ctx.strokeStyle = map.theme === "cave" ? "#6B526E" : "#C6993A";
  ctx.lineWidth = 4;
  ctx.strokeRect(RPG_TILE - 2, RPG_TILE - 2, worldW - RPG_TILE * 2 + 4, worldH - RPG_TILE * 2 + 4);

  // Buildings
  for (const b of map.buildings) {
    const bx = b.x * RPG_TILE, by = b.y * RPG_TILE, bw = b.w * RPG_TILE, bh = b.h * RPG_TILE;
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(bx + 6, by + 10, bw, bh);
    ctx.fillStyle = b.color;
    ctx.fillRect(bx, by + 18, bw, bh - 18);
    // Roof
    ctx.fillStyle = b.roof;
    ctx.fillRect(bx - 6, by, bw + 12, 26);
    ctx.fillStyle = "#1C3B2B";
    ctx.fillRect(bx + bw / 2 - 14, by + bh - 28, 28, 28); // Door
    // Signboard
    ctx.fillStyle = "rgba(19, 40, 29, 0.88)";
    ctx.fillRect(bx + 6, by + bh - 54, bw - 12, 20);
    ctx.fillStyle = "#E8C670";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label, bx + bw / 2, by + bh - 40);
  }

  // Portals
  for (const p of map.portals) {
    const px = p.x * RPG_TILE + 20, py = p.y * RPG_TILE + 20;
    const pulse = 14 + Math.sin(now / 260) * 3;
    ctx.fillStyle = "rgba(232, 198, 112, 0.28)";
    ctx.beginPath(); ctx.arc(px, py, pulse + 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#E8C670";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#FAF6EE";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(p.label, px, py - 20);
  }

  // Chests
  for (const c of map.chests) {
    if ((rpg.openedChests || []).includes(c.id)) continue;
    const cx = c.x * RPG_TILE + 8, cy = c.y * RPG_TILE + 10;
    ctx.fillStyle = c.herb ? "#4F7D5A" : "#9B6D38";
    ctx.fillRect(cx, cy, 24, 20);
    ctx.fillStyle = "#E8C670";
    ctx.fillRect(cx, cy + 7, 24, 4);
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#FAF6EE";
    ctx.fillText(c.label, cx + 12, cy - 4);
  }

  const idleFrame = Math.floor(now / 360) % 2 === 0 ? 0 : 2;

  // NPCs
  for (const n of map.npcs) {
    const nx = n.x * RPG_TILE, ny = n.y * RPG_TILE;
    drawRpgSprite(ctx, `npc_${n.id}`, 0, idleFrame, nx - 4, ny - 4, 48);
    ctx.fillStyle = "rgba(19, 40, 29, 0.8)";
    ctx.fillRect(nx - 14, ny - 15, 68, 14);
    ctx.fillStyle = "#FAF6EE";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(n.name, nx + 20, ny - 5);
    // Quest badge
    const hasQ = RPG_QUEST_DEFS.some(q => q.npc === n.id && (rpg.quests[q.id] === "available" || (rpg.quests[q.id] === "active" && getQuestProgress(q) >= q.target)));
    if (hasQ) {
      ctx.fillStyle = "#E8C670";
      ctx.beginPath(); ctx.arc(nx + 34, ny - 16, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#13281D";
      ctx.font = "bold 10px sans-serif";
      ctx.fillText("!", nx + 34, ny - 13);
    }
  }

  // Roaming Monsters
  for (const m of map.monsters) {
    const mx = m.x * RPG_TILE + Math.sin(now / 700 + m.x) * 14;
    const my = m.y * RPG_TILE;
    const mFrame = Math.floor(now / 220) % 4;
    drawRpgSprite(ctx, `mon_${m.id}`, 0, mFrame, mx - 4, my - 4, 48);
    ctx.fillStyle = "rgba(107, 82, 110, 0.88)";
    ctx.fillRect(mx - 12, my - 14, 64, 13);
    ctx.fillStyle = "#FAF6EE";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(m.name, mx + 20, my - 4);
  }

  // Pet following behind player
  const petOffsets = [{ x: 0, y: -32 }, { x: 32, y: 0 }, { x: -32, y: 0 }, { x: 0, y: 32 }];
  const po = petOffsets[rpg.dir] || petOffsets[0];
  const petFrame = window._rpgWalkTick > 0 ? Math.floor(window._rpgWalkTick) % 4 : idleFrame;
  drawRpgSprite(ctx, `pet_${state.user.petId || "turtle"}`, rpg.dir, petFrame, rpg.x + po.x, rpg.y + po.y, 34, { walking: window._rpgWalkTick > 0 });

  // Player Hero (4-direction animated sprite)
  const heroFrame = window._rpgWalkTick > 0 ? Math.floor(window._rpgWalkTick) % 4 : idleFrame;
  drawRpgSprite(ctx, `breed_${state.user.breedId || "orange"}`, rpg.dir, heroFrame, rpg.x - 4, rpg.y - 4, 48, { walking: window._rpgWalkTick > 0, showDir: true });
  ctx.fillStyle = "#E8C670";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(state.user.daoTitle || "宗主", rpg.x + 20, rpg.y - 4);

  ctx.restore();
}

function openNpcDialogue(npcId) {
  SoundEngine.click();
  const npc = NPCS.find(n => n.id === npcId) || NPCS[0];
  const rpg = ensureRpgState();
  const npcQuests = RPG_QUEST_DEFS.filter(q => q.npc === npcId);

  let extraButtons = "";
  if (npcId === "baibao_daoist") {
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
  if ((rpg.herbs || 0) < 1) {
    showToast("靈草不足！請前往【新手竹林】採集靈草", "plum");
    return;
  }
  rpg.herbs -= 1;
  rpg.bag.push("heal_pill");
  SoundEngine.xp();
  saveState();
  showToast("⚗️ 成功煉製 1 顆「回春靈丹」！（這次沒炸爐！）", "gold");
  closeModal();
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
  if ((rpg.spiritStones || 0) < it.price) {
    showToast("靈石不足！去多背單字或打怪賺靈石吧！", "plum");
    return;
  }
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
      <div class="text-xs font-bold text-ink">道具列表 (💎 靈石 ${rpg.spiritStones || 0} ・ 🌿 靈草 ${rpg.herbs || 0})</div>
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

function rpgPrayIncense() {
  SoundEngine.xp();
  addXp(10, "在被單宗主殿香爐前虔誠祈福");
  state.user.sectStability = Math.min(100, (state.user.sectStability ?? 82) + 5);
  saveState();
  showToast("🪔 香煙裊裊！修為 +10、宗門穩定度 +5", "gold");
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
          ${[
            ["wood", "🪵 伐木修繕 (+木材)"],
            ["herb", "🌿 靈田採藥 (+靈草)"],
            ["study", "📚 藏經整理 (+修為)"],
            ["patrol", "🛡️ 山門巡邏 (+穩定度)"]
          ].map(([k, lbl]) => `
            <button onclick="setDiscipleJob('${k}')" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${job === k ? "bg-ink text-gold-light border-gold" : "bg-beige text-ink border-gold/25"}">${lbl}</button>
          `).join("")}
        </div>
        <button onclick="collectDiscipleYield()" class="w-full py-2 rounded-xl jade-plaque-gold text-xs font-black">📦 收取弟子今日產出</button>
      </div>
      <div class="text-right"><button onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">關閉</button></div>
    </div>
  `);
}

function setDiscipleJob(job) {
  SoundEngine.click();
  ensureRpgState().discipleJob = job;
  saveState();
  openSectBuildModal();
}

function collectDiscipleYield() {
  const rpg = ensureRpgState();
  const d = rpg.disciples || 2;
  const job = rpg.discipleJob || "wood";
  SoundEngine.xp();
  if (job === "wood") { rpg.wood = (rpg.wood ?? 12) + d * 4; showToast(`🪵 弟子伐木歸來，獲得木材 +${d * 4}！`, "gold"); }
  else if (job === "herb") { rpg.herbs = (rpg.herbs || 0) + d; showToast(`🌿 弟子靈田採收，獲得靈草 +${d}！`, "gold"); }
  else if (job === "study") { addXp(d * 8, "弟子整理藏經閣心得"); showToast(`📚 弟子獻上單字筆記，修為 +${d * 8}！`, "gold"); }
  else { state.user.sectStability = Math.min(100, (state.user.sectStability ?? 82) + d * 5); showToast(`🛡️ 弟子巡邏驅趕妖獸，宗門穩定度 +${d * 5}！`, "gold"); }
  saveState();
  openSectBuildModal();
}

function upgradeBedsheetSect(stoneCost, woodCost) {
  const rpg = ensureRpgState();
  if ((rpg.spiritStones || 0) < stoneCost || (rpg.wood ?? 12) < woodCost) {
    return showToast(`資源不足！需要 💎${stoneCost} 靈石與 🪵${woodCost} 木材`, "plum");
  }
  rpg.spiritStones -= stoneCost;
  rpg.wood = (rpg.wood ?? 12) - woodCost;
  rpg.sectLevel = (rpg.sectLevel || 1) + 1;
  state.user.sectStability = Math.min(100, (state.user.sectStability ?? 82) + 20);
  SoundEngine.breakthrough();
  try { confetti({ particleCount: 90, spread: 80, origin: { y: 0.55 }, colors: ["#C6993A", "#E8C670", "#4F7D5A"] }); } catch (e) {}
  saveState();
  showToast(`🏯 被單宗華麗升級至 Lv.${rpg.sectLevel}！宗門外觀已蛻變！`, "gold");
  closeModal();
  if (window._phaserActiveScene && rpg.mapId === "bedsheet_sect") {
    window._phaserActiveScene.scene.restart();
  }
  render();
}

function recruitBedsheetDisciple(cost) {
  const rpg = ensureRpgState();
  if ((rpg.spiritStones || 0) < cost) return showToast("靈石不足！", "plum");
  rpg.spiritStones -= cost;
  rpg.disciples = (rpg.disciples || 2) + 1;
  SoundEngine.xp();
  saveState();
  showToast(`🎉 成功招募新弟子！目前共有 ${rpg.disciples} 位弟子！`, "gold");
  openSectBuildModal();
  render();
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
