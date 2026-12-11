// =========================================================================
// 60FPS HAND-PAINTED 2D RPG ENGINE (Clean Code & SOLID Architecture)
// - SRP: RpgAssetCache, RpgViewport, RpgCollisionService, NpcWanderController,
//        SpriteAnimationResolver, RpgActionRegistry, RpgWorldRenderer,
//        RpgWorldController, RpgBattleController
// - OCP: Declarative RpgActionRegistry (ZERO eval())
// - Reference-grade Xianxia visuals: swirling amethyst/jade arcane portals,
//   luminous library tome auras, cloud-scroll plaques, live circular minimap dot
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
      { x: 688, y: 215, w: 240, h: 110, label: "宗門主殿", actionId: "openSectStoryModal" },
      { x: 315, y: 255, w: 150, h: 90,  label: "藏經閣（進入室內）", actionId: "teleport:library_indoor", questHint: "study" },
      { x: 1050, y: 245, w: 165, h: 90, label: "功法殿", actionId: "navigate:custom" },
      { x: 255, y: 430, w: 150, h: 85,  label: "修煉場", actionId: "navigate:study" },
      { x: 240, y: 590, w: 150, h: 80,  label: "靈獸園", actionId: "navigate:cave" }
    ],
    portals: [
      { x: 1110, y: 585, targetMap: "bedsheet_sect", tx: 688, ty: 540, style: "sect", label: "前往【被單宗】➔" }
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
      { x: 688, y: 230, w: 220, h: 105, label: "宗門主殿（進入室內）", actionId: "teleport:sect_hall_indoor" },
      { x: 325, y: 320, w: 160, h: 90,  label: "藏經閣（進入室內）", actionId: "teleport:library_indoor", questHint: "study" },
      { x: 1045, y: 315, w: 160, h: 90, label: "煉丹房／建設", actionId: "openSectBuildModal" },
      { x: 1085, y: 540, w: 165, h: 85, label: "修煉場", actionId: "navigate:study" }
    ],
    portals: [
      { x: 190, y: 530, targetMap: "duoshi_sect", tx: 1040, ty: 560, style: "sect", label: "⬅ 返回【多乨宗】" },
      { x: 688, y: 690, targetMap: "adventure_forest", tx: 688, ty: 150, style: "arcane", label: "⬇ 進入【新手竹林】" },
      { x: 1215, y: 660, targetMap: "parallel_world", tx: 688, ty: 560, reqRealm: 2, style: "arcane", label: "🌌 平行時空（築基期彩蛋）" }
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
      { x: 688, y: 265, w: 220, h: 95, label: "掌門書案（宗門建設）", actionId: "openSectBuildModal" },
      { x: 1125, y: 560, w: 150, h: 85, label: "青銅香爐（上香祈福）", actionId: "rpgPrayIncense" }
    ],
    portals: [
      { x: 688, y: 695, targetMap: "bedsheet_sect", tx: 688, ty: 360, style: "sect", label: "⬇ 走出【被單宗廣場】" }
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
      { x: 382, y: 275, w: 145, h: 120, kind: "book", aura: "cyan", verb: "閱讀", label: "系統秘訣（內建單字庫）", actionId: "navigate:library" },
      { x: 785, y: 262, w: 155, h: 120, kind: "book", aura: "gold", verb: "閱讀", label: "我的秘訣（自創單字本）", actionId: "navigate:custom" },
      { x: 1126, y: 290, w: 145, h: 120, kind: "book", aura: "cyan", verb: "開啟", label: "單字修煉台", actionId: "navigate:study" },
      { x: 1252, y: 535, w: 115, h: 90, kind: "rest", verb: "休息", label: "休息一下（靈貓軟墊）", actionId: "rpgRestInLibrary" }
    ],
    portals: [
      { x: 688, y: 695, targetMap: "bedsheet_sect", tx: 375, ty: 430, style: "sect", label: "⬇ 走出【被單宗廣場】" }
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
      { x: 255, y: 230, w: 165, h: 95, label: "靜心修煉亭", actionId: "navigate:study" }
    ],
    portals: [
      { x: 688, y: 80,  targetMap: "bedsheet_sect", tx: 688, ty: 610, style: "sect", label: "⬆ 返回【被單宗】" },
      { x: 1235, y: 400, targetMap: "spider_cave", tx: 220, ty: 440, style: "arcane", label: "深入【蜘蛛洞穴】➔" }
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
      { x: 720, y: 310, w: 200, h: 110, label: "蜘蛛洞穴深處（秘境挑戰）", actionId: "navigate:trial", questHint: "trialWins" }
    ],
    portals: [
      { x: 155, y: 635, targetMap: "adventure_forest", tx: 1140, ty: 400, style: "sect", label: "⬅ 返回【新手竹林】" }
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
      { x: 688, y: 240, w: 220, h: 100, label: "時空裂縫祭壇（領取彩蛋）", actionId: "claimParallelEasterEgg" }
    ],
    portals: [
      { x: 688, y: 690, targetMap: "bedsheet_sect", tx: 1120, ty: 610, style: "arcane", label: "⬇ 返回【原本世界的被單宗】" }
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

// =========================================================================
// STATE & PROGRESSION HELPERS (SRP: Pure State Accessors)
// =========================================================================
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
      quests: {
        q_duoshi_1: "available",
        q_qinghan_1: "available",
        q_wang_1: "available",
        q_xiaoyao_1: "available",
        q_queen_1: "available"
      },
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
    const item = RPG_ITEMS[itemId];
    if (item) {
      atk += (item.atk || 0);
      bonusHp += (item.hp || 0);
    }
  });
  return { atk, maxHp: 3 + bonusHp };
}

function getQuestProgress(quest) {
  const rpg = ensureRpgState();
  const progressCalculators = {
    study: () => state.user.totalReviews || 0,
    mastered: () => Object.values(state.mastery).filter(v => v === "familiar").length,
    kills: () => rpg.kills || 0,
    herb: () => rpg.herbs || 0,
    trialWins: () => state.quests.trialWins || 0
  };
  const calc = progressCalculators[quest.type];
  return calc ? Math.min(quest.target, calc()) : 0;
}

// =========================================================================
// 1. SRP: RpgAssetCache — Manages image loading & cutout sprite resolution
// =========================================================================
class RpgAssetCache {
  constructor() {
    this._cache = new Map();
  }

  getImage(src) {
    if (!src) return null;
    if (!this._cache.has(src)) {
      const img = new Image();
      img.src = src;
      this._cache.set(src, img);
    }
    return this._cache.get(src);
  }

  getCutout(key, fallbackSrc) {
    const src = (typeof CUTOUT_ASSETS !== "undefined" && CUTOUT_ASSETS[key])
      ? CUTOUT_ASSETS[key]
      : fallbackSrc;
    return this.getImage(src);
  }

  resolveMapBackground(map, sectLevel) {
    const mapBgResolvers = {
      bedsheet_sect: () => ASSETS[`mapBedsheetLv${sectLevel}`],
      sect_hall_indoor: () => ASSETS.mapHallIndoor,
      library_indoor: () => ASSETS.mapLibraryIndoor,
      adventure_forest: () => ASSETS.mapForest,
      spider_cave: () => ASSETS.mapCave,
      parallel_world: () => ASSETS.mapBedsheetLv2,
      duoshi_sect: () => ASSETS.mapDuoshi
    };
    const resolver = mapBgResolvers[map.id] || mapBgResolvers.duoshi_sect;
    return this.getImage(resolver());
  }
}

// =========================================================================
// 2. SRP: RpgViewport — HiDPI canvas sizing, object-cover mapping & camera
// =========================================================================
class RpgViewport {
  constructor(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.camX = 0;
    this.camY = 0;
    this.follow = true;
  }

  syncBackingStore(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  screenToWorld(canvas, ev) {
    const rect = canvas.getBoundingClientRect();
    const pt = ev.touches?.[0] || ev.changedTouches?.[0] || ev;
    const scale = Math.max(rect.width / this.worldWidth, rect.height / this.worldHeight);
    const offsetX = (rect.width - this.worldWidth * scale) / 2;
    const offsetY = (rect.height - this.worldHeight * scale) / 2;
    return {
      x: (pt.clientX - rect.left - offsetX) / scale,
      y: (pt.clientY - rect.top - offsetY) / scale
    };
  }

  applyWorldTransform(ctx, canvas) {
    const scale = Math.max(canvas.width / this.worldWidth, canvas.height / this.worldHeight);
    const ox = (canvas.width - this.worldWidth * scale) / 2;
    const oy = (canvas.height - this.worldHeight * scale) / 2;
    ctx.setTransform(
      scale, 0, 0, scale,
      ox - Math.round(this.camX) * scale,
      oy - Math.round(this.camY) * scale
    );
  }

  panTo(baseCamX, baseCamY, deltaX, deltaY) {
    this.follow = false;
    this.camX = Math.max(-120, Math.min(120, baseCamX - deltaX));
    this.camY = Math.max(-80, Math.min(80, baseCamY - deltaY));
  }

  smoothFollow() {
    if (!this.follow) return;
    this.camX += (0 - this.camX) * 0.12;
    this.camY += (0 - this.camY) * 0.12;
  }

  enableFollow() {
    this.follow = true;
  }
}

// =========================================================================
// 3. SRP: RpgCollisionService — World boundary, obstacles & building boxes
// =========================================================================
class RpgCollisionService {
  constructor(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
  }

  isBlocked(map, px, py) {
    if (px < 56 || px > this.worldWidth - 56 || py < 80 || py > this.worldHeight - 44) {
      return true;
    }
    if (map.obstacles) {
      for (const obs of map.obstacles) {
        if (px > obs.x1 && px < obs.x2 && py > obs.y1 && py < obs.y2) return true;
      }
    }
    for (const b of map.buildings) {
      if (b.kind === "book" || b.kind === "rest") continue;
      const x1 = b.x - b.w * 0.42;
      const x2 = b.x + b.w * 0.42;
      const y1 = b.y - b.h * 0.42;
      const y2 = b.y + b.h * 0.35;
      if (px > x1 && px < x2 && py > y1 && py < y2) return true;
    }
    return false;
  }
}

// =========================================================================
// 4. SRP: NpcWanderController — Autonomous NPC wandering & player greeting
// =========================================================================
class NpcWanderController {
  constructor(collisionService) {
    this._collision = collisionService;
    this._states = new Map();
  }

  getRuntime(map, npc) {
    const key = `${map.id}:${npc.id}`;
    if (!this._states.has(key)) {
      this._states.set(key, {
        x: npc.x,
        y: npc.y,
        homeX: npc.x,
        homeY: npc.y,
        tx: npc.x,
        ty: npc.y,
        wait: 1.2 + Math.random() * 2.5,
        flipX: false,
        walking: false,
        walkTick: 0
      });
    }
    return this._states.get(key);
  }

  updateAll(map, rpg, dt) {
    for (const npc of map.npcs) {
      const st = this.getRuntime(map, npc);
      const distToPlayer = Math.hypot(rpg.x - st.x, rpg.y - st.y);
      if (distToPlayer < 105) {
        st.walking = false;
        st.flipX = rpg.x < st.x;
        continue;
      }
      if (st.wait > 0) {
        this._tickIdleWait(map, st, dt);
      } else {
        this._tickWalkStep(map, st, dt);
      }
    }
  }

  _tickIdleWait(map, st, dt) {
    st.wait -= dt;
    st.walking = false;
    if (st.wait > 0) return;
    for (let tries = 0; tries < 6; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 22 + Math.random() * 44;
      const cx = st.homeX + Math.cos(ang) * rad;
      const cy = st.homeY + Math.sin(ang) * rad;
      if (!this._collision.isBlocked(map, cx, cy)) {
        st.tx = cx;
        st.ty = cy;
        break;
      }
    }
  }

  _tickWalkStep(map, st, dt) {
    const dx = st.tx - st.x;
    const dy = st.ty - st.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      st.walking = false;
      st.wait = 2.4 + Math.random() * 3.2;
      return;
    }
    const step = 42 * dt;
    const nx = st.x + (dx / dist) * step;
    const ny = st.y + (dy / dist) * step;
    if (!this._collision.isBlocked(map, nx, ny)) {
      st.x = nx;
      st.y = ny;
      st.flipX = dx < -1;
      st.walking = true;
      st.walkTick += dt * 7;
    } else {
      st.walking = false;
      st.wait = 1.8 + Math.random() * 2.0;
    }
  }
}

// =========================================================================
// 5. SRP: SpriteAnimationResolver — 4-beat Contact-Passing walk cycle
// =========================================================================
class SpriteAnimationResolver {
  resolveHeroPose(rpg, heroCutoutKey, walkTick, now) {
    const walking = walkTick > 0;
    const cycle = Math.floor(walkTick * 1.45) % 4;
    const strideWave = Math.sin(walkTick * Math.PI * 0.72);
    const bobY = walking ? -Math.abs(strideWave) * 9.5 : 0;
    const breath = walking ? (Math.abs(strideWave) * 1.6 - 0.65) : Math.sin(now / 420);
    let tilt = walking ? strideWave * 0.085 : 0;
    let dirKey = heroCutoutKey;
    let flipX = false;

    const hasAsset = (k) => typeof CUTOUT_ASSETS !== "undefined" && Boolean(CUTOUT_ASSETS[k]);

    if (rpg.dir === 3 && hasAsset(`${heroCutoutKey}_back`)) {
      dirKey = `${heroCutoutKey}_back`;
      flipX = walking && (cycle === 1 || cycle === 2);
    } else if ((rpg.dir === 1 || rpg.dir === 2) && hasAsset(`${heroCutoutKey}_side`)) {
      flipX = rpg.dir === 1;
      if (!walking) {
        dirKey = heroCutoutKey;
      } else if (cycle === 0) {
        dirKey = `${heroCutoutKey}_side`;
      } else if (cycle === 2 && hasAsset(`${heroCutoutKey}_side2`)) {
        dirKey = `${heroCutoutKey}_side2`;
      }
      if (walking) tilt = (rpg.dir === 1 ? -0.05 : 0.05) + strideWave * 0.055;
    } else if (walking) {
      if (hasAsset(`${heroCutoutKey}_walk`)) {
        if (cycle === 1) { dirKey = `${heroCutoutKey}_walk`; flipX = false; }
        else if (cycle === 3) { dirKey = `${heroCutoutKey}_walk`; flipX = true; }
      } else {
        flipX = (cycle === 1 || cycle === 2);
      }
    }

    return { dirKey, flipX, bobY, breath, tilt };
  }

  drawStandingCutout(ctx, img, cx, footY, targetH, opts = {}) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const drawH = targetH;
    const drawW = Math.min(targetH * 1.35, Math.max(targetH * 0.52, targetH * aspect));

    ctx.save();
    const shadowScale = opts.bobY ? Math.max(0.75, 1 + opts.bobY * 0.025) : 1;
    ctx.fillStyle = "rgba(18, 34, 24, 0.30)";
    ctx.beginPath();
    ctx.ellipse(cx, footY + 1, drawW * 0.34 * shadowScale, Math.max(5, drawH * 0.095) * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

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
}

// =========================================================================
// 6. OCP: RpgActionRegistry — Declarative Strategy Dispatch (ZERO eval()!)
// =========================================================================
class RpgActionRegistry {
  constructor() {
    this._buildingActions = new Map([
      ["openSectStoryModal", () => openSectStoryModal()],
      ["openSectBuildModal", () => openSectBuildModal()],
      ["rpgPrayIncense", () => rpgPrayIncense()],
      ["rpgRestInLibrary", () => rpgRestInLibrary()],
      ["claimParallelEasterEgg", () => claimParallelEasterEgg()],
      ["teleport:library_indoor", () => rpgTeleport("library_indoor")],
      ["teleport:sect_hall_indoor", () => rpgTeleport("sect_hall_indoor")],
      ["navigate:library", () => navigate("library")],
      ["navigate:custom", () => navigate("custom")],
      ["navigate:study", () => navigate("study")],
      ["navigate:cave", () => navigate("cave")],
      ["navigate:trial", () => navigate("trial")]
    ]);

    this._targetHandlers = new Map([
      ["portal", (target) => rpgTeleport(target.data.targetMap)],
      ["npc", (target) => openNpcDialogue(target.data.id)],
      ["building", (target) => this._executeBuildingAction(target.data.actionId)],
      ["monster", (target) => {
        SoundEngine.dramaSting();
        startTrialBattle(target.data.id);
      }],
      ["chest", (target) => this._openChest(target.data)]
    ]);
  }

  registerBuildingAction(actionId, handler) {
    this._buildingActions.set(actionId, handler);
  }

  execute(target) {
    if (!target) return;
    const handler = this._targetHandlers.get(target.type);
    if (handler) handler(target);
  }

  _executeBuildingAction(actionId) {
    SoundEngine.click();
    const fn = this._buildingActions.get(actionId);
    if (fn) fn();
  }

  _openChest(chest) {
    const rpg = ensureRpgState();
    if ((rpg.openedChests || []).includes(chest.id)) return;
    SoundEngine.xp();
    rpg.openedChests.push(chest.id);
    rpg.spiritStones = (rpg.spiritStones || 0) + (chest.stones || 0);
    if (chest.herb) rpg.herbs = (rpg.herbs || 0) + chest.herb;
    if (chest.item) rpg.bag.push(chest.item);
    saveState();
    const itemLabel = chest.item && RPG_ITEMS[chest.item]
      ? ` + ${RPG_ITEMS[chest.item].icon} ${RPG_ITEMS[chest.item].name}`
      : "";
    const herbLabel = chest.herb ? ` + 🌿 靈草x${chest.herb}` : "";
    showToast(`✨ 開啟 ${chest.label}：靈石 +${chest.stones}${herbLabel}${itemLabel}`, "gold");
  }
}

// =========================================================================
// 7. SRP: RpgWorldRenderer — Reference-Grade Hand-Painted World Renderer
// =========================================================================
class RpgWorldRenderer {
  constructor(assetCache, viewport, npcController, spriteResolver) {
    this._assets = assetCache;
    this._viewport = viewport;
    this._npcs = npcController;
    this._sprites = spriteResolver;
    this._lastTickerText = "";
  }

  renderFrame(ctx, canvas, now, frameCtx) {
    const { map, rpg, user, walkTick, nearestTarget, hoverTarget, dust, particles, hitBoxes } = frameCtx;
    const isParallel = map.id === "parallel_world";
    const sectLv = Math.max(1, Math.min(4, rpg.sectLevel || 1));

    hitBoxes.length = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.save();
    this._viewport.applyWorldTransform(ctx, canvas);

    this._renderBackground(ctx, map, sectLv, isParallel);
    this._renderWaterRipples(ctx, map, now);
    this._renderBuildingPlaques(ctx, map, rpg, now, nearestTarget, hoverTarget, hitBoxes);
    this._renderArcanePortals(ctx, map, user, now, hitBoxes);
    this._renderChests(ctx, map, rpg, now, hitBoxes);
    this._renderEntities(ctx, map, rpg, user, now, walkTick, isParallel, dust, hitBoxes);
    this._renderAmbientFx(ctx, map, now, isParallel, particles);

    ctx.restore();

    this.syncMinimapIndicator(rpg);
    this.syncSystemTicker(map, nearestTarget);
  }

  syncMinimapIndicator(rpg) {
    const dot = document.getElementById("rpgMinimapDot");
    if (!dot) return;
    const pctX = Math.max(12, Math.min(88, (rpg.x / RPG_WORLD_W) * 100));
    const pctY = Math.max(14, Math.min(86, (rpg.y / RPG_WORLD_H) * 100));
    dot.style.left = `${pctX.toFixed(1)}%`;
    dot.style.top = `${pctY.toFixed(1)}%`;
  }

  syncSystemTicker(map, nearestTarget) {
    const el = document.getElementById("rpgSystemTickerText");
    if (!el) return;
    const nextText = nearestTarget
      ? `系統：靠近【${nearestTarget.prompt}】— 按 E 鍵或直接點擊互動`
      : `系統：歡迎來到【${map.name}】！WASD 移動・點擊建築或按 E 互動`;
    if (nextText !== this._lastTickerText) {
      this._lastTickerText = nextText;
      el.textContent = nextText;
    }
  }

  _renderBackground(ctx, map, sectLv, isParallel) {
    ctx.fillStyle = "#1B3326";
    ctx.fillRect(0, 0, RPG_WORLD_W, RPG_WORLD_H);
    const bgImg = this._assets.resolveMapBackground(map, sectLv);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      if (isParallel) ctx.filter = "hue-rotate(38deg) saturate(1.15)";
      ctx.drawImage(bgImg, 0, 0, RPG_WORLD_W, RPG_WORLD_H);
      ctx.filter = "none";
    }
  }

  _renderWaterRipples(ctx, map, now) {
    if (map.id !== "bedsheet_sect") return;
    for (const [rx, ry, off] of [[1065, 225, 0], [1120, 200, 0.4], [1030, 255, 0.7]]) {
      const t = ((now / 2200) + off) % 1;
      ctx.strokeStyle = `rgba(220, 248, 240, ${(1 - t) * 0.7})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 14 + t * 28, 6 + t * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  _renderBuildingPlaques(ctx, map, rpg, now, nearestTarget, hoverTarget, hitBoxes) {
    for (const b of map.buildings) {
      const isNear = nearestTarget && nearestTarget.data === b;
      const isHover = hoverTarget && hoverTarget.data === b;
      const px = b.x;
      const py = b.kind === "book" ? b.y + 66 : (b.y + b.h * 0.48);
      const pw = Math.max(122, b.label.length * 13.5);
      const ph = 28;

      if (b.kind === "book") {
        this._renderLibraryTomeAura(ctx, b, now, isNear || isHover);
      } else if (b.kind === "rest") {
        this._renderRestSleepBubbles(ctx, b, now);
      } else if (isNear || isHover) {
        this._renderSelectionHalo(ctx, b, now);
      }

      const showQuestPin = Boolean(b.questHint && RPG_QUEST_DEFS.some(
        q => q.type === b.questHint && (rpg.quests[q.id] || "available") !== "done"
      ));
      this._drawCloudScrollPlaque(ctx, px, py, pw, ph, b.label, isNear || isHover, showQuestPin, now);

      if (isNear) {
        this._drawFloatingPromptBubble(ctx, px, b.y - 38 + Math.sin(now / 220) * 3, `按下 E 鍵${b.verb || "進入"}・點擊開啟`);
      }

      hitBoxes.push({
        x1: Math.min(px - pw / 2, b.x - b.w / 2) - 14,
        y1: b.y - b.h / 2 - 14,
        x2: Math.max(px + pw / 2, b.x + b.w / 2) + 14,
        y2: py + ph / 2 + 14,
        target: { type: "building", data: b, prompt: `${b.verb || "進入"} ${b.label}` }
      });
    }
  }

  _renderLibraryTomeAura(ctx, b, now, active) {
    const isGold = b.aura === "gold";
    const baseRgb = isGold ? "255, 206, 92" : "106, 214, 255";
    const pulse = 0.42 + Math.sin(now / 300 + b.x) * 0.18;
    ctx.save();
    const grad = ctx.createRadialGradient(b.x, b.y + 18, 6, b.x, b.y + 18, b.w * 0.56);
    grad.addColorStop(0, `rgba(${baseRgb}, ${active ? 0.52 : pulse * 0.65})`);
    grad.addColorStop(0.65, `rgba(${baseRgb}, ${active ? 0.22 : 0.12})`);
    grad.addColorStop(1, `rgba(${baseRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 18, b.w * 0.56, b.h * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rising spirit motes around the luminous tome
    for (let i = 0; i < 4; i++) {
      const phase = ((now / 1600) + i * 0.25 + b.x * 0.01) % 1;
      const mx = b.x + Math.sin(phase * Math.PI * 2 + i * 2) * 32;
      const my = b.y + 38 - phase * 62;
      ctx.fillStyle = `rgba(${baseRgb}, ${(1 - phase) * 0.85})`;
      ctx.beginPath();
      ctx.arc(mx, my, 2.2 + (1 - phase) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderRestSleepBubbles(ctx, b, now) {
    ctx.save();
    ctx.font = "bold 13px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < 2; i++) {
      const t = ((now / 1800) + i * 0.5) % 1;
      const zx = b.x + 22 + t * 14;
      const zy = b.y - 6 - t * 28;
      ctx.fillStyle = `rgba(255, 248, 224, ${(1 - t) * 0.9})`;
      ctx.fillText(i === 0 ? "Z" : "z", zx, zy);
    }
    ctx.restore();
  }

  _renderSelectionHalo(ctx, b, now) {
    ctx.save();
    ctx.strokeStyle = "rgba(232, 198, 112, 0.88)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 10, b.w * 0.42, b.h * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawCloudScrollPlaque(ctx, px, py, pw, ph, label, highlighted, showAlertPin, now) {
    ctx.save();
    const xL = px - pw / 2;
    const xR = px + pw / 2;
    const yT = py - ph / 2;
    const yB = py + ph / 2;
    const notch = 6;

    const traceCloudPlaque = (pad) => {
      const l = xL + pad, r = xR - pad, t = yT + pad, b = yB - pad;
      ctx.beginPath();
      ctx.moveTo(l + notch, t);
      ctx.lineTo(r - notch, t);
      ctx.quadraticCurveTo(r - notch * 0.2, t, r - 1, t + 5);
      ctx.quadraticCurveTo(r + 4, py, r - 1, b - 5);
      ctx.quadraticCurveTo(r - notch * 0.2, b, r - notch, b);
      ctx.lineTo(l + notch, b);
      ctx.quadraticCurveTo(l + notch * 0.2, b, l + 1, b - 5);
      ctx.quadraticCurveTo(l - 4, py, l + 1, t + 5);
      ctx.quadraticCurveTo(l + notch * 0.2, t, l + notch, t);
      ctx.closePath();
    };

    ctx.shadowColor = "rgba(18, 12, 4, 0.44)";
    ctx.shadowBlur = highlighted ? 14 : 8;
    ctx.shadowOffsetY = 3.5;

    const grad = ctx.createLinearGradient(px, yT, px, yB);
    grad.addColorStop(0, highlighted ? "#FFFDF7" : "#FFFBF0");
    grad.addColorStop(0.55, highlighted ? "#F9EBC8" : "#F3E2BA");
    grad.addColorStop(1, highlighted ? "#E8CA88" : "#E1C489");

    ctx.fillStyle = grad;
    ctx.strokeStyle = highlighted ? "#C88A24" : "#5F3B15";
    ctx.lineWidth = highlighted ? 3 : 2.5;
    traceCloudPlaque(0);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = "transparent";

    ctx.strokeStyle = highlighted ? "rgba(255, 248, 210, 0.95)" : "rgba(214, 168, 82, 0.72)";
    ctx.lineWidth = 1.1;
    traceCloudPlaque(3.2);
    ctx.stroke();

    ctx.fillStyle = highlighted ? "#C9851C" : "#8A5A22";
    for (const rx of [xL + 8.5, xR - 8.5]) {
      ctx.beginPath();
      ctx.moveTo(rx, py - 2.6);
      ctx.lineTo(rx + 2.6, py);
      ctx.lineTo(rx, py + 2.6);
      ctx.lineTo(rx - 2.6, py);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = "#341E08";
    ctx.font = "bold 13px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, px, py + 4.8);

    if (showAlertPin) {
      const pinY = yT + 2 + Math.sin(now / 240) * 2;
      ctx.fillStyle = "#DC2626";
      ctx.strokeStyle = "#FFF8E6";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(xR - 2, pinY, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFFDF7";
      ctx.font = "bold 11px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
      ctx.fillText("!", xR - 2, pinY + 4);
    }

    ctx.restore();
  }

  _drawFloatingPromptBubble(ctx, px, hy, hint) {
    const hw = Math.max(144, hint.length * 11.5);
    ctx.save();
    ctx.shadowColor = "rgba(10, 20, 14, 0.45)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    const bGrad = ctx.createLinearGradient(px, hy - 14, px, hy + 12);
    bGrad.addColorStop(0, "rgba(33, 68, 48, 0.96)");
    bGrad.addColorStop(1, "rgba(18, 40, 28, 0.96)");
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = "#E8C670";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px - hw / 2, hy - 14, hw, 25, 12.5);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(px - 6, hy + 10);
    ctx.lineTo(px + 6, hy + 10);
    ctx.lineTo(px, hy + 16);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#FFF8E4";
    ctx.font = "bold 11px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(hint, px, hy + 2.5);
    ctx.restore();
  }

  _renderArcanePortals(ctx, map, user, now, hitBoxes) {
    for (const p of map.portals) {
      const isLocked = p.reqRealm && (user.realmIndex || 0) < p.reqRealm;
      const isArcane = p.style === "arcane" || p.targetMap === "parallel_world" || p.targetMap === "spider_cave";
      const baseR = 23 + Math.sin(now / 280) * 3;
      const rot = now / 650;

      ctx.save();
      ctx.translate(p.x, p.y);

      // Outer radiant halo
      const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, baseR + 14);
      if (isArcane) {
        grad.addColorStop(0, "rgba(244, 214, 255, 0.95)");
        grad.addColorStop(0.45, "rgba(168, 85, 247, 0.72)");
        grad.addColorStop(1, "rgba(126, 34, 206, 0)");
      } else {
        grad.addColorStop(0, "rgba(255, 248, 210, 0.90)");
        grad.addColorStop(0.5, "rgba(226, 184, 94, 0.55)");
        grad.addColorStop(1, "rgba(79, 125, 90, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, baseR + 14, 0, Math.PI * 2);
      ctx.fill();

      // Swirling spiral arcs (matching reference amethyst/gold portal vortices)
      ctx.strokeStyle = isArcane ? "rgba(243, 212, 255, 0.92)" : "rgba(255, 240, 178, 0.92)";
      ctx.lineWidth = 2.2;
      for (let arm = 0; arm < 3; arm++) {
        const a0 = rot + (arm * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.78, a0, a0 + 1.35);
        ctx.stroke();
      }

      // Orbiting spirit sparks
      ctx.fillStyle = isArcane ? "#F5D0FE" : "#FFF3C4";
      for (let i = 0; i < 4; i++) {
        const a = -rot * 1.4 + (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (baseR + 3), Math.sin(a) * (baseR + 3), 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Portal scroll label
      const lbl = isLocked ? `🔒 ${p.label}` : p.label;
      const lw = Math.max(118, lbl.length * 12 + 18);
      ctx.save();
      const ptGrad = ctx.createLinearGradient(p.x, p.y - 50, p.x, p.y - 26);
      ptGrad.addColorStop(0, isArcane ? "rgba(74, 34, 114, 0.94)" : "rgba(33, 74, 52, 0.94)");
      ptGrad.addColorStop(1, isArcane ? "rgba(42, 18, 68, 0.95)" : "rgba(18, 42, 29, 0.95)");
      ctx.fillStyle = ptGrad;
      ctx.strokeStyle = isArcane ? "#D8B4FE" : "#E2B85E";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect(p.x - lw / 2, p.y - 50, lw, 24, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFF8E4";
      ctx.font = "bold 11px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lbl, p.x, p.y - 34);
      ctx.restore();

      hitBoxes.push({
        x1: p.x - lw / 2,
        y1: p.y - 50,
        x2: p.x + lw / 2,
        y2: p.y + 30,
        target: { type: "portal", data: p, prompt: p.label }
      });
    }
  }

  _renderChests(ctx, map, rpg, now, hitBoxes) {
    for (const c of map.chests) {
      if ((rpg.openedChests || []).includes(c.id)) continue;
      const bob = Math.sin(now / 360) * 4;
      ctx.font = "28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(c.herb ? "🌿" : "🎁", c.x, c.y + bob);

      ctx.save();
      ctx.fillStyle = "rgba(252, 246, 229, 0.94)";
      ctx.strokeStyle = "#8A5E2B";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(c.x - 44, c.y - 37, 88, 19, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#2E1D0B";
      ctx.font = "bold 10px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
      ctx.fillText(c.label, c.x, c.y - 24);
      ctx.restore();

      hitBoxes.push({
        x1: c.x - 42,
        y1: c.y - 36,
        x2: c.x + 42,
        y2: c.y + 22,
        target: { type: "chest", data: c, prompt: `開啟 ${c.label}` }
      });
    }
  }

  _renderEntities(ctx, map, rpg, user, now, walkTick, isParallel, dust, hitBoxes) {
    const entities = [];
    const idleFrame = Math.floor(now / 380) % 2 === 0 ? 0 : 2;
    const walking = walkTick > 0;
    const heroFrame = walking ? Math.floor(walkTick) % 4 : idleFrame;

    // 1. Wandering NPCs
    for (const n of map.npcs) {
      const npcObj = (typeof NPCS !== "undefined" ? NPCS : []).find(x => x.id === n.id);
      const st = this._npcs.getRuntime(map, n);
      entities.push({
        y: st.y,
        draw: () => {
          const npcWave = Math.sin(st.walkTick * Math.PI * 0.7);
          if (isParallel) {
            drawRpgSprite(ctx, `npc_${n.id}`, st.flipX ? 1 : 0, st.walking ? Math.floor(st.walkTick) % 4 : idleFrame, st.x - 36, st.y - 62, 72);
          } else {
            this._sprites.drawStandingCutout(ctx, this._assets.getCutout(`npc_${n.id}`, npcObj?.img), st.x, st.y + 4, 86, {
              bobY: st.walking ? -Math.abs(npcWave) * 5.5 : 0,
              breath: st.walking ? (Math.abs(npcWave) * 1.2 - 0.5) : Math.sin(now / 460 + n.x),
              tilt: st.walking ? npcWave * 0.06 : Math.sin(now / 920 + n.x) * 0.02,
              flipX: st.flipX
            });
          }
          const npcLabelY = isParallel ? st.y - 76 : st.y - 104;
          this._drawNpcNameplate(ctx, n, st, rpg, npcLabelY, now);
          hitBoxes.push({
            x1: st.x - 44,
            y1: npcLabelY,
            x2: st.x + 44,
            y2: st.y + 12,
            target: { type: "npc", data: n, prompt: `與 ${n.name} 對話` }
          });
        }
      });
    }

    // 2. Patrol Monsters
    for (const m of map.monsters) {
      const monObj = (typeof MONSTERS !== "undefined" ? MONSTERS : []).find(x => x.id === m.id);
      const mx = m.x + Math.sin(now / 700 + m.x) * 26;
      entities.push({
        y: m.y,
        draw: () => {
          const monFlip = Math.cos(now / 700 + m.x) < 0;
          this._sprites.drawStandingCutout(ctx, this._assets.getCutout(`mon_${m.id}`, monObj?.img), mx, m.y + 4, 84, {
            bobY: -Math.abs(Math.sin(now / 280)) * 5,
            breath: Math.sin(now / 320),
            flipX: monFlip
          });
          ctx.fillStyle = "rgba(107, 82, 110, 0.90)";
          ctx.beginPath();
          ctx.roundRect(mx - 46, m.y - 102, 92, 20, 6);
          ctx.fill();
          ctx.fillStyle = "#FAF6EE";
          ctx.font = "bold 11.5px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(m.name, mx, m.y - 88);
          hitBoxes.push({
            x1: mx - 44,
            y1: m.y - 102,
            x2: mx + 44,
            y2: m.y + 12,
            target: { type: "monster", data: m, prompt: `⚔️ 迎戰 ${m.name}` }
          });
        }
      });
    }

    // 3. Spirit Pet
    const petObj = (typeof PETS !== "undefined" ? PETS : []).find(x => x.id === user.petId) || PETS[0];
    const petOff = [{ x: 0, y: -52 }, { x: 56, y: 4 }, { x: -56, y: 4 }, { x: 0, y: 52 }][rpg.dir] || { x: 0, y: -52 };
    const petCutoutKey = `pet_${user.petId || "turtle"}`;
    entities.push({
      y: rpg.y + petOff.y,
      draw: () => {
        if (isParallel) {
          drawRpgSprite(ctx, petCutoutKey, rpg.dir, heroFrame, rpg.x + petOff.x - 26, rpg.y + petOff.y - 46, 54);
        } else {
          this._sprites.drawStandingCutout(ctx, this._assets.getCutout(petCutoutKey, petObj?.img), rpg.x + petOff.x, rpg.y + petOff.y + 4, 60, {
            bobY: walking ? -Math.abs(Math.sin(now / 95)) * 6 : 0,
            breath: walking ? 0 : Math.sin(now / 380),
            tilt: walking ? Math.sin(now / 95) * 0.08 : 0,
            flipX: rpg.dir === 1
          });
        }
      }
    });

    // Footstep dust puffs underneath player
    for (const d of dust) {
      ctx.fillStyle = `rgba(250, 246, 238, ${d.life * 0.55})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * (1.3 - d.life * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Player Hero
    const heroBreed = getBreed(user.charId, user.breedId);
    const heroCutoutKey = `${user.charId === "dog" ? "dog" : "cat"}_${heroBreed?.id || (user.charId === "dog" ? "shiba" : "orange")}`;
    entities.push({
      y: rpg.y,
      draw: () => {
        if (isParallel) {
          drawRpgSprite(ctx, `breed_${user.breedId || "orange"}`, rpg.dir, heroFrame, rpg.x - 38, rpg.y - 64, 76);
        } else {
          const pose = this._sprites.resolveHeroPose(rpg, heroCutoutKey, walkTick, now);
          this._sprites.drawStandingCutout(ctx, this._assets.getCutout(pose.dirKey, heroBreed?.img), rpg.x, rpg.y + 4, 92, {
            bobY: pose.bobY,
            breath: pose.breath,
            tilt: pose.tilt,
            flipX: pose.flipX
          });
        }
        this._drawHeroNameplate(ctx, rpg.x, isParallel ? rpg.y - 82 : rpg.y - 110, user.daoTitle || "宗主");
      }
    });

    entities.sort((a, b) => a.y - b.y);
    for (const entity of entities) entity.draw();
  }

  _drawNpcNameplate(ctx, npc, st, rpg, labelY, now) {
    const npW = Math.max(86, npc.name.length * 13 + 22);
    ctx.save();
    ctx.shadowColor = "rgba(12, 22, 16, 0.35)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    const npGrad = ctx.createLinearGradient(st.x, labelY, st.x, labelY + 21);
    npGrad.addColorStop(0, "rgba(34, 76, 54, 0.93)");
    npGrad.addColorStop(1, "rgba(19, 44, 31, 0.94)");
    ctx.fillStyle = npGrad;
    ctx.strokeStyle = "#E2B85E";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(st.x - npW / 2, labelY, npW, 22, 9);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#FFF9EA";
    ctx.font = "bold 11.5px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(npc.name, st.x, labelY + 14.5);

    const hasQuest = RPG_QUEST_DEFS.some(
      q => q.npc === npc.id && (rpg.quests[q.id] === "available" || (rpg.quests[q.id] === "active" && getQuestProgress(q) >= q.target))
    );
    if (hasQuest) {
      const qy = labelY + 2 + Math.sin(now / 200) * 3;
      ctx.fillStyle = "#F5C443";
      ctx.strokeStyle = "#6B4310";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(st.x + npW / 2 - 2, qy, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#2E1A04";
      ctx.font = "bold 12px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
      ctx.fillText("!", st.x + npW / 2 - 2, qy + 4.2);
    }
    ctx.restore();
  }

  _drawHeroNameplate(ctx, x, y, title) {
    const hW = Math.max(96, title.length * 13 + 26);
    ctx.save();
    ctx.shadowColor = "rgba(18, 28, 20, 0.36)";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 2;
    const hGrad = ctx.createLinearGradient(x, y, x, y + 22);
    hGrad.addColorStop(0, "#FEF9EB");
    hGrad.addColorStop(1, "#EDD8A6");
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = "#7C5222";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x - hW / 2, y, hW, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#2D5E45";
    ctx.beginPath();
    ctx.arc(x - hW / 2 + 8, y + 11, 2.3, 0, Math.PI * 2);
    ctx.arc(x + hW / 2 - 8, y + 11, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2C1A08";
    ctx.font = "bold 11.5px 'LXGW WenKai TC', 'Noto Sans TC', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, x, y + 15);
    ctx.restore();
  }

  _renderAmbientFx(ctx, map, now, isParallel, particles) {
    if (map.theme === "indoor") return;
    for (const p of particles) {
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
}

// =========================================================================
// 8. DIP: RpgWorldController — Orchestrates Game Loop, Input & Interaction
// =========================================================================
class RpgWorldController {
  constructor(deps) {
    this._viewport = deps.viewport;
    this._collision = deps.collision;
    this._npcs = deps.npcs;
    this._actions = deps.actions;
    this._renderer = deps.renderer;

    this._keys = {};
    this._padDir = { dx: 0, dy: 0 };
    this._rafId = null;
    this._lastTime = 0;
    this._drag = null;
    this._walkTick = 0;
    this._hitBoxes = [];
    this._nearestTarget = null;
    this._hoverTarget = null;
    this._dust = [];
    this._particles = Array.from({ length: 28 }, () => ({
      x: Math.random() * RPG_WORLD_W,
      y: Math.random() * RPG_WORLD_H,
      vx: 14 + Math.random() * 18,
      vy: 16 + Math.random() * 24,
      r: 2.5 + Math.random() * 3.5,
      phase: Math.random() * Math.PI * 2
    }));

    this._bindKeyboardOnce();
  }

  _bindKeyboardOnce() {
    if (window._rpgKeyBound) return;
    window._rpgKeyBound = true;
    window.addEventListener("keydown", (e) => {
      if (state.page !== "hall" || this._isModalOpen()) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        this._keys[k] = true;
        this._viewport.enableFollow();
        e.preventDefault();
      } else if (k === " " || k === "e" || k === "enter") {
        e.preventDefault();
        this.interactNearest();
      }
    });
    window.addEventListener("keyup", (e) => {
      this._keys[e.key.toLowerCase()] = false;
    });
    window.addEventListener("blur", () => this.clearInputs());
  }

  _isModalOpen() {
    return Boolean(document.querySelector("#modalOverlay:not(.hidden)"));
  }

  clearInputs() {
    this._keys = {};
    this._padDir = { dx: 0, dy: 0 };
  }

  setPadDirection(dx, dy) {
    this._padDir = { dx, dy };
    if (dx !== 0 || dy !== 0) this._viewport.enableFollow();
  }

  stop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  start() {
    this.stop();
    const canvas = document.getElementById("rpgWorldCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    this._bindPointerControls(canvas);

    const rpg = ensureRpgState();
    const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
    if (typeof SoundEngine !== "undefined" && SoundEngine.playBgm) {
      SoundEngine.playBgm(map.theme === "indoor" ? "indoor" : map.theme === "cave" ? "battle" : "sect");
    }

    this._lastTime = performance.now();
    const tick = (now) => {
      if (state.page !== "hall" || !document.getElementById("rpgWorldCanvas")) {
        this._rafId = null;
        return;
      }
      const dt = Math.min(0.05, (now - this._lastTime) / 1000);
      this._lastTime = now;
      this._viewport.syncBackingStore(canvas);
      this._update(dt, now);
      this._renderer.renderFrame(ctx, canvas, now, {
        map: RPG_MAPS[ensureRpgState().mapId] || RPG_MAPS.duoshi_sect,
        rpg: ensureRpgState(),
        user: state.user,
        walkTick: this._walkTick,
        nearestTarget: this._nearestTarget,
        hoverTarget: this._hoverTarget,
        dust: this._dust,
        particles: this._particles,
        hitBoxes: this._hitBoxes
      });
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  interactNearest() {
    const rpg = ensureRpgState();
    const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
    const target = this._findNearestInteractable(map, rpg, performance.now());
    if (!target) {
      showToast("請移動到建築、NPC、寶箱旁，或直接用滑鼠點擊地圖上的牌匾與角色！");
      return;
    }
    this.clearInputs();
    this._actions.execute(target);
  }

  _bindPointerControls(canvas) {
    if (canvas._boundRpgPointer) return;
    canvas._boundRpgPointer = true;

    const findHitboxAt = (wx, wy) => {
      for (let i = this._hitBoxes.length - 1; i >= 0; i--) {
        const hb = this._hitBoxes[i];
        if (wx >= hb.x1 && wx <= hb.x2 && wy >= hb.y1 && wy <= hb.y2) return hb;
      }
      return null;
    };

    const onDown = (ev) => {
      if (this._isModalOpen()) return;
      const p = this._viewport.screenToWorld(canvas, ev);
      this._drag = { sx: p.x, sy: p.y, cx: this._viewport.camX, cy: this._viewport.camY, moved: false };
    };

    const onMove = (ev) => {
      if (this._isModalOpen()) return;
      const p = this._viewport.screenToWorld(canvas, ev);
      if (this._drag) {
        const dx = p.x - this._drag.sx;
        const dy = p.y - this._drag.sy;
        if (Math.hypot(dx, dy) > 8) {
          this._drag.moved = true;
          this._viewport.panTo(this._drag.cx, this._drag.cy, dx, dy);
        }
      } else {
        const hb = findHitboxAt(p.x + this._viewport.camX, p.y + this._viewport.camY);
        this._hoverTarget = hb ? hb.target : null;
        canvas.style.cursor = hb ? "pointer" : "grab";
      }
    };

    const onUp = (ev) => {
      if (!this._drag) return;
      const wasDrag = this._drag.moved;
      const endPos = this._viewport.screenToWorld(canvas, ev);
      this._drag = null;
      if (!wasDrag) {
        const hb = findHitboxAt(endPos.x + this._viewport.camX, endPos.y + this._viewport.camY);
        if (hb) {
          this.clearInputs();
          this._actions.execute(hb.target);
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

  _update(dt, now) {
    if (this._isModalOpen()) {
      this.clearInputs();
      this._walkTick = 0;
      return;
    }

    const rpg = ensureRpgState();
    const map = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
    if (rpg.x < 40 || rpg.x > RPG_WORLD_W) {
      rpg.x = map.spawn.x;
      rpg.y = map.spawn.y;
    }

    this._updatePlayerMovement(map, rpg, dt);
    this._updateDustParticles(dt);
    this._npcs.updateAll(map, rpg, dt);
    this._viewport.smoothFollow();

    this._nearestTarget = this._findNearestInteractable(map, rpg, now);
    this._syncFloatingPromptButton();
  }

  _updatePlayerMovement(map, rpg, dt) {
    let dx = this._padDir.dx || 0;
    let dy = this._padDir.dy || 0;
    if (this._keys["a"] || this._keys["arrowleft"]) dx -= 1;
    if (this._keys["d"] || this._keys["arrowright"]) dx += 1;
    if (this._keys["w"] || this._keys["arrowup"]) dy -= 1;
    if (this._keys["s"] || this._keys["arrowdown"]) dy += 1;

    if (dx === 0 && dy === 0) {
      this._walkTick = 0;
      return;
    }

    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    rpg.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);

    const speed = 250 * dt;
    const prevX = rpg.x;
    const prevY = rpg.y;
    if (!this._collision.isBlocked(map, rpg.x + dx * speed, rpg.y)) rpg.x += dx * speed;
    if (!this._collision.isBlocked(map, rpg.x, rpg.y + dy * speed)) rpg.y += dy * speed;

    if (Math.hypot(rpg.x - prevX, rpg.y - prevY) > 0.2) {
      this._walkTick += dt * 9;
      if (Math.random() < 0.28) {
        this._dust.push({
          x: rpg.x + (Math.random() - 0.5) * 18,
          y: rpg.y + 2 + (Math.random() - 0.5) * 6,
          r: 3 + Math.random() * 3.5,
          life: 1.0
        });
      }
    } else {
      this._walkTick = 0;
    }
  }

  _updateDustParticles(dt) {
    for (let i = this._dust.length - 1; i >= 0; i--) {
      this._dust[i].life -= dt * 2.4;
      this._dust[i].y -= dt * 10;
      if (this._dust[i].life <= 0) this._dust.splice(i, 1);
    }
  }

  _findNearestInteractable(map, rpg, now) {
    let best = null;
    let bestDist = 115;

    for (const p of map.portals) {
      const d = Math.hypot(rpg.x - p.x, rpg.y - p.y);
      if (d < bestDist) { bestDist = d; best = { type: "portal", data: p, prompt: p.label }; }
    }
    for (const n of map.npcs) {
      const st = this._npcs.getRuntime(map, n);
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
      const maxR = (b.kind === "book" || b.kind === "rest") ? 145 : 120;
      const d = Math.hypot(rpg.x - b.x, rpg.y - anchorY);
      if (d < maxR && d < bestDist + 35) {
        bestDist = d;
        best = { type: "building", data: b, prompt: `${b.verb || "進入"} ${b.label}`, wx: b.x, wy: b.y - 26 };
      }
    }
    return best;
  }

  _syncFloatingPromptButton() {
    const promptEl = document.getElementById("rpgInteractPrompt");
    if (!promptEl) return;
    if (this._nearestTarget) {
      promptEl.textContent = `按下 E 鍵或點擊・${this._nearestTarget.prompt}`;
      promptEl.classList.remove("hidden");
    } else {
      promptEl.classList.add("hidden");
    }
  }
}

// =========================================================================
// 9. SRP: RpgBattleController — 60fps Canvas Battle Scene Renderer
// =========================================================================
class RpgBattleController {
  constructor(assetCache, spriteResolver) {
    this._assets = assetCache;
    this._sprites = spriteResolver;
    this._rafId = null;
    this._anim = { mode: "idle", t: 0, skillId: null };
  }

  stop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  start() {
    const mount = document.getElementById("phaserBattleMount");
    if (!mount) return;
    if (!mount.querySelector("canvas")) {
      mount.innerHTML = `<canvas id="rpgBattleCanvas" width="820" height="250" class="w-full h-full block"></canvas>`;
    }
    const canvas = document.getElementById("rpgBattleCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (typeof SoundEngine !== "undefined" && SoundEngine.playBgm) SoundEngine.playBgm("battle");

    const t = state.trial;
    const u = state.user;
    const monster = MONSTERS.find(m => m.id === t.monsterId) || MONSTERS[0];
    const bgImg = this._assets.getImage(ASSETS.trialBg);
    const heroImg = this._assets.getImage(getBreed(u.charId, u.breedId).img);
    const petImg = this._assets.getImage((PETS.find(p => p.id === u.petId) || PETS[0]).img);
    const monImg = this._assets.getImage(monster.img);

    window._phaserBattleScene = {
      playHeroAttack: (skillId) => { this._anim = { mode: "hero", skillId, t: 1 }; },
      playBossAttack: () => { this._anim = { mode: "boss", skillId: null, t: 1 }; },
      playBossDefeat: () => { this._anim = { mode: "defeat", skillId: null, t: 1 }; }
    };

    this.stop();
    const drawFrame = (now) => {
      if (!document.getElementById("rpgBattleCanvas")) {
        this._rafId = null;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
      }
      ctx.fillStyle = "rgba(18, 30, 24, 0.28)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      let heroX = 215, bossX = 615, heroHit = false, bossHit = false;
      if (this._anim.mode === "hero" && this._anim.t > 0) {
        heroX = 215 + Math.sin(this._anim.t * Math.PI) * 260;
        bossHit = this._anim.t < 0.65 && this._anim.t > 0.2;
        this._anim.t = Math.max(0, this._anim.t - 0.045);
      } else if (this._anim.mode === "boss" && this._anim.t > 0) {
        bossX = 615 - Math.sin(this._anim.t * Math.PI) * 260;
        heroHit = this._anim.t < 0.65 && this._anim.t > 0.2;
        this._anim.t = Math.max(0, this._anim.t - 0.045);
      }

      this._sprites.drawStandingCutout(ctx, petImg, 112, 214, 74, { breath: Math.sin(now / 340) });
      this._sprites.drawStandingCutout(ctx, heroImg, heroX, 216, 128, { breath: Math.sin(now / 380), hitFlash: heroHit });
      this._sprites.drawStandingCutout(ctx, monImg, bossX, 216, 132, { breath: Math.sin(now / 420), hitFlash: bossHit, defeated: state.trial.bossHp === 0 });

      if (bossHit) {
        ctx.fillStyle = "rgba(232, 198, 112, 0.9)";
        ctx.font = "bold 28px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(this._anim.skillId === "pet" ? "💦✨" : "⚔️💥", bossX, 110);
      }
      this._rafId = requestAnimationFrame(drawFrame);
    };
    this._rafId = requestAnimationFrame(drawFrame);
  }
}

// =========================================================================
// COMPOSITION ROOT (Dependency Injection Container)
// =========================================================================
const rpgEngineServices = (() => {
  const assetCache = new RpgAssetCache();
  const viewport = new RpgViewport(RPG_WORLD_W, RPG_WORLD_H);
  const collision = new RpgCollisionService(RPG_WORLD_W, RPG_WORLD_H);
  const npcs = new NpcWanderController(collision);
  const sprites = new SpriteAnimationResolver();
  const actions = new RpgActionRegistry();
  const renderer = new RpgWorldRenderer(assetCache, viewport, npcs, sprites);
  const world = new RpgWorldController({ viewport, collision, npcs, actions, renderer });
  const battle = new RpgBattleController(assetCache, sprites);
  return { assetCache, viewport, collision, npcs, sprites, actions, renderer, world, battle };
})();

// =========================================================================
// PUBLIC FACADE ENTRY POINTS (Preserved for UI & HTML Event Hooks)
// =========================================================================
function rpgRestInLibrary() {
  const rpg = ensureRpgState();
  const maxHp = typeof getPlayerMaxHp === "function" ? getPlayerMaxHp() : 5;
  rpg.hp = maxHp;
  saveState();
  SoundEngine.xp();
  showToast("😴 在藏經閣軟墊小憩片刻，靈氣與體力完全恢復！", "gold");
  render();
}

function rpgPadMove(dx, dy) { rpgEngineServices.world.setPadDirection(dx, dy); }
function stopRpgLoop() { rpgEngineServices.world.stop(); }
function destroyPhaserRpg() { rpgEngineServices.world.stop(); }
function destroyPhaserBattle() { rpgEngineServices.battle.stop(); }
function startPhaserRpgWorld() { rpgEngineServices.world.start(); }
function startRpgWorld() { rpgEngineServices.world.start(); }
function rpgInteract() { rpgEngineServices.world.interactNearest(); }
function startPhaserBattleScene() { rpgEngineServices.battle.start(); }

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
  rpgEngineServices.viewport.enableFollow();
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

// =========================================================================
// NPC DIALOGUE, SHOP, BAG, SECT BUILDING & AUDIO SETTINGS MODALS
// =========================================================================
function openNpcDialogue(npcId) {
  SoundEngine.click();
  const npc = NPCS.find(n => n.id === npcId) || NPCS[0];
  const rpg = ensureRpgState();
  const npcQuests = RPG_QUEST_DEFS.filter(q => q.npc === npcId);

  const npcActionBuilders = {
    duoshi_master: () => {
      const lbl = rpg.tokenAwarded ? "🎬 重溫宗主令牌授印小短劇" : "🏅 領取被單宗宗主令牌（播放授印小短劇）";
      return `<button onclick="closeModal(); playTokenAwardDrama();" class="px-4 py-2 rounded-xl jade-plaque-gold text-xs font-black">${lbl}</button>`;
    },
    baibao_daoist: () => `<button onclick="closeModal(); openRpgShopModal();" class="px-4 py-2 rounded-xl jade-plaque-gold text-xs font-black">🛒 開啟百寶商店</button>`,
    wang_xiaopang: () => `<button onclick="closeModal(); openSectBuildModal();" class="px-4 py-2 rounded-xl jade-plaque-gold text-xs font-black">🏯 被單宗建設與弟子</button>`,
    lin_aotian: () => `<button onclick="closeModal(); startTrialBattle('roach');" class="px-4 py-2 rounded-xl bg-plum text-cream text-xs font-bold">⚔️ 切磋單字對決</button>`,
    su_xiaoyao: () => `<button onclick="rpgBrewPill()" class="px-4 py-2 rounded-xl jade-plaque-btn text-xs font-bold">⚗️ 煉製回春靈丹 (消耗1靈草)</button>`
  };
  const extraButtons = npcActionBuilders[npcId] ? npcActionBuilders[npcId]() : "";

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

function _renderPavilionLeftStatus(rpg, stats) {
  const u = state.user;
  const realm = getCurrentRealm();
  const cutoutKey = (u.breedId && CUTOUT_ASSETS[u.breedId]) ? u.breedId : (u.charId === "dog" ? "dog_shiba" : "cat_orange");
  const heroSrc = CUTOUT_ASSETS[cutoutKey] || CUTOUT_ASSETS.cat_orange;
  const xpPct = Math.min(100, Math.round(((u.xp - realm.minXp) / Math.max(1, (realm.maxXp - realm.minXp))) * 100));
  const eqWeapon = RPG_ITEMS[rpg.equipped.weapon];
  const eqRobe = RPG_ITEMS[rpg.equipped.robe];
  const eqAcc = RPG_ITEMS[rpg.equipped.accessory];

  return `
    <div class="pavilion-status-col flex flex-col items-center justify-between p-3.5 sm:p-4 rounded-xl relative min-w-0 overflow-hidden">
      <div class="pavilion-ribbon-banner px-5 py-1 text-xs font-black tracking-widest text-[#3D2407]">角色狀態</div>
      <div class="text-center mt-2">
        <div class="font-xianxia text-lg sm:text-xl font-black text-[#2B1A08] tracking-wide">${escapeHtml(u.daoTitle)}</div>
        <div class="inline-flex items-center gap-1.5 mt-1 px-3 py-0.5 rounded-full bg-[#E5F0E6] border border-[#6E9E7D] text-[11px] font-bold text-[#1E4431] shadow-sm">
          <span>Lv.${realm.id + 1}</span>
          <span class="opacity-50">|</span>
          <span>${realm.badge} ${realm.name}</span>
        </div>
      </div>
      <div class="grid grid-cols-[60px_minmax(0,1fr)_60px] items-center gap-1.5 w-full my-2.5">
        <div class="flex flex-col gap-2.5 items-center min-w-0">
          <div class="flex flex-col items-center">
            <div class="pavilion-slot-box w-14 h-14 flex flex-col items-center justify-center text-center" title="宗主法冠（隨境界進階）">
              <span class="text-lg leading-none">${realm.badge}</span>
              <span class="text-[9px] font-bold text-[#4A2E0B] truncate w-full px-1 mt-0.5">${realm.name.slice(0, 3)}冠</span>
            </div>
            <span class="text-[10px] font-bold text-[#6E4A1E] mt-1">頭部</span>
          </div>
          <div class="flex flex-col items-center">
            <div class="pavilion-slot-box w-14 h-14 flex flex-col items-center justify-center text-center ${eqRobe ? "is-equipped" : ""}" title="${eqRobe ? eqRobe.name : "尚未裝備道袍"}">
              <span class="text-lg leading-none">${eqRobe ? eqRobe.icon : "👘"}</span>
              <span class="text-[9px] font-bold text-[#4A2E0B] truncate w-full px-1 mt-0.5">${eqRobe ? eqRobe.name.slice(0, 4) : "未裝備"}</span>
            </div>
            <span class="text-[10px] font-bold text-[#6E4A1E] mt-1">道袍</span>
          </div>
        </div>
        <div class="relative flex flex-col items-center justify-end min-w-0 min-h-[156px] sm:min-h-[172px]">
          <div class="absolute inset-x-2 bottom-4 top-2 rounded-full bg-radial pointer-events-none" style="background:radial-gradient(circle, rgba(255,232,164,0.42) 0%, rgba(164,224,186,0.16) 55%, transparent 75%);"></div>
          <img src="${heroSrc}" alt="${escapeHtml(u.daoTitle)}" class="relative z-10 h-28 sm:h-32 max-w-full w-auto object-contain drop-shadow-[0_6px_10px_rgba(24,52,36,0.28)] -mb-3.5 animate-float" />
          <svg viewBox="0 0 220 74" class="w-full max-w-[144px] h-auto relative z-0 drop-shadow-[0_6px_10px_rgba(40,90,64,0.28)]" aria-hidden="true">
            <defs>
              <linearGradient id="lotusOuter" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#BCE6C9" />
                <stop offset="65%" stop-color="#6DA884" />
                <stop offset="100%" stop-color="#3F7456" />
              </linearGradient>
              <linearGradient id="lotusInner" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#E4F7E9" />
                <stop offset="100%" stop-color="#87C09C" />
              </linearGradient>
            </defs>
            <ellipse cx="110" cy="60" rx="82" ry="11" fill="#2A543D" opacity="0.22" />
            <path d="M26,38 Q48,14 78,34 Q60,52 26,38 Z" fill="url(#lotusOuter)" stroke="#2F5E44" stroke-width="1.8" />
            <path d="M194,38 Q172,14 142,34 Q160,52 194,38 Z" fill="url(#lotusOuter)" stroke="#2F5E44" stroke-width="1.8" />
            <path d="M40,46 Q68,22 104,44 Q78,62 40,46 Z" fill="url(#lotusInner)" stroke="#2F5E44" stroke-width="1.8" />
            <path d="M180,46 Q152,22 116,44 Q142,62 180,46 Z" fill="url(#lotusInner)" stroke="#2F5E44" stroke-width="1.8" />
            <ellipse cx="110" cy="34" rx="56" ry="14" fill="#D5F1DD" stroke="#3F7456" stroke-width="1.8" />
            <path d="M74,48 Q110,24 146,48 Q110,68 74,48 Z" fill="url(#lotusInner)" stroke="#2F5E44" stroke-width="2" />
            <path d="M54,54 Q84,42 110,58 Q82,66 54,54 Z" fill="url(#lotusOuter)" stroke="#2F5E44" stroke-width="1.6" />
            <path d="M166,54 Q136,42 110,58 Q138,66 166,54 Z" fill="url(#lotusOuter)" stroke="#2F5E44" stroke-width="1.6" />
          </svg>
        </div>
        <div class="flex flex-col gap-2.5 items-center min-w-0">
          <div class="flex flex-col items-center">
            <div class="pavilion-slot-box w-14 h-14 flex flex-col items-center justify-center text-center ${eqWeapon ? "is-equipped" : ""}" title="${eqWeapon ? eqWeapon.name : "尚未裝備武器"}">
              <span class="text-lg leading-none">${eqWeapon ? eqWeapon.icon : "🗡️"}</span>
              <span class="text-[9px] font-bold text-[#4A2E0B] truncate w-full px-1 mt-0.5">${eqWeapon ? eqWeapon.name.slice(0, 4) : "未裝備"}</span>
            </div>
            <span class="text-[10px] font-bold text-[#6E4A1E] mt-1">武器</span>
          </div>
          <div class="flex flex-col items-center">
            <div class="pavilion-slot-box w-14 h-14 flex flex-col items-center justify-center text-center ${eqAcc ? "is-equipped" : ""}" title="${eqAcc ? eqAcc.name : "尚未裝備玉佩"}">
              <span class="text-lg leading-none">${eqAcc ? eqAcc.icon : "🟢"}</span>
              <span class="text-[9px] font-bold text-[#4A2E0B] truncate w-full px-1 mt-0.5">${eqAcc ? eqAcc.name.slice(0, 4) : "未裝備"}</span>
            </div>
            <span class="text-[10px] font-bold text-[#6E4A1E] mt-1">法寶</span>
          </div>
        </div>
      </div>
      <div class="w-full space-y-1 mt-1">
        <div class="flex items-center justify-between text-[10px] font-bold text-[#6E4A1E] px-1">
          <span>修為進境</span>
          <span>${u.xp} / ${realm.maxXp} XP</span>
        </div>
        <div class="h-4 rounded-full p-0.5 bg-[#3D2C18] border border-[#B88B44] shadow-inner relative overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500" style="width:${xpPct}%;background:linear-gradient(90deg,#3D8F63 0%,#72C488 60%,#E8C974 100%);"></div>
        </div>
      </div>
      <div class="grid grid-cols-4 gap-1.5 w-full mt-3.5 pt-2.5 border-t border-[#C6993A]/30">
        <div class="flex flex-col items-center text-center">
          <div class="pavilion-hex-badge bg-gradient-to-b from-[#D95353] to-[#942929] text-white">❤️</div>
          <div class="text-[9px] font-bold text-[#6E4A1E] mt-1">生命</div>
          <div class="text-xs font-black text-[#2B1A08]">${stats.maxHp}</div>
        </div>
        <div class="flex flex-col items-center text-center">
          <div class="pavilion-hex-badge bg-gradient-to-b from-[#E59842] to-[#A65B17] text-white">⚔️</div>
          <div class="text-[9px] font-bold text-[#6E4A1E] mt-1">攻擊</div>
          <div class="text-xs font-black text-[#2B1A08]">${stats.atk}</div>
        </div>
        <div class="flex flex-col items-center text-center">
          <div class="pavilion-hex-badge bg-gradient-to-b from-[#4B9B6A] to-[#235E3B] text-white">💎</div>
          <div class="text-[9px] font-bold text-[#6E4A1E] mt-1">靈石</div>
          <div class="text-xs font-black text-[#2B1A08]">${rpg.spiritStones || 0}</div>
        </div>
        <div class="flex flex-col items-center text-center">
          <div class="pavilion-hex-badge bg-gradient-to-b from-[#8B62B8] to-[#523078] text-white">✨</div>
          <div class="text-[9px] font-bold text-[#6E4A1E] mt-1">修為</div>
          <div class="text-xs font-black text-[#2B1A08]">${u.xp}</div>
        </div>
      </div>
    </div>
  `;
}

function _getItemStars(it) {
  const count = it.price >= 140 ? 4 : it.price >= 80 ? 3 : it.price >= 35 ? 2 : 1;
  return "★".repeat(count);
}

function openRpgShopModal() {
  SoundEngine.click();
  const rpg = ensureRpgState();
  const stats = getRpgPlayerStats();
  openModal(`
    <div class="text-left grid grid-cols-1 lg:grid-cols-[336px_minmax(0,1fr)] gap-4 sm:gap-5 items-stretch">
      ${_renderPavilionLeftStatus(rpg, stats)}
      <div class="flex flex-col justify-between space-y-3.5 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" onclick="openRpgBagModal()" class="px-3.5 py-1.5 rounded-t-xl border border-[#B88B44]/55 bg-[#EFE2C3] text-[#6E4A1E] text-xs font-bold hover:bg-[#F8EED8] transition">🎒 宗主行囊 (${rpg.bag.length})</button>
          <div class="px-4 py-1.5 rounded-t-xl bg-gradient-to-b from-[#A9773E] to-[#7D5122] border border-[#E6C57B] text-[#FFF9E8] text-xs sm:text-sm font-black tracking-wider shadow">🏯 百寶靈閣・裝備與丹藥</div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[46vh] overflow-y-auto pr-1">
          ${Object.values(RPG_ITEMS).map(it => {
            const owned = rpg.bag.includes(it.id) && it.slot !== "consumable";
            return `
              <div class="pavilion-item-card p-2.5 flex flex-col items-center text-center justify-between gap-1.5">
                <div class="w-12 h-12 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE1BE] border border-[#C6993A]/55 flex items-center justify-center text-2xl shadow-inner">${it.icon}</div>
                <div class="text-[10px] text-[#C68A1E] tracking-widest leading-none">${_getItemStars(it)}</div>
                <div class="font-bold text-xs text-[#2B1A08] leading-tight">${it.name}</div>
                <div class="text-[10px] text-[#5E472D] leading-snug line-clamp-2 min-h-[26px]">${it.desc}</div>
                <button type="button" onclick="buyRpgItem('${it.id}')" class="w-full py-1.5 px-2 rounded-lg ${owned ? "bg-[#E2EFE6] text-[#285A3F] border border-[#72A684]" : "pavilion-price-pill"} text-[11px] font-black transition hover:brightness-105">
                  ${owned ? "✓ 已擁有・再買" : `💎 ${it.price} 靈石`}
                </button>
              </div>
            `;
          }).join("")}
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#C6993A]/35">
          <div class="flex items-center gap-2 text-xs font-black text-[#3D2407]">
            <span class="px-3 py-1 rounded-full bg-[#FFF7DF] border border-[#C6993A] shadow-sm">💎 持有靈石：${rpg.spiritStones || 0}</span>
          </div>
          <button type="button" onclick="closeModal()" class="pavilion-jade-btn px-6 py-2 text-xs sm:text-sm font-black tracking-wider">確認返回</button>
        </div>
      </div>
    </div>
  `, { wide: true, title: "靈寶仙閣・百寶商鋪" });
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
    <div class="text-left grid grid-cols-1 lg:grid-cols-[336px_minmax(0,1fr)] gap-4 sm:gap-5 items-stretch">
      ${_renderPavilionLeftStatus(rpg, stats)}
      <div class="flex flex-col justify-between space-y-3.5 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <div class="px-4 py-1.5 rounded-t-xl bg-gradient-to-b from-[#A9773E] to-[#7D5122] border border-[#E6C57B] text-[#FFF9E8] text-xs sm:text-sm font-black tracking-wider shadow">🎒 宗主行囊與裝備</div>
          <button type="button" onclick="openRpgShopModal()" class="px-3.5 py-1.5 rounded-t-xl border border-[#B88B44]/55 bg-[#EFE2C3] text-[#6E4A1E] text-xs font-bold hover:bg-[#F8EED8] transition">🏯 前往百寶商鋪</button>
        </div>
        <div class="flex flex-wrap gap-2 text-[11px] font-bold text-[#4A2E0B] bg-[#F3E7CB] px-3 py-1.5 rounded-lg border border-[#C6993A]/40">
          <span>💎 靈石 ${rpg.spiritStones || 0}</span>
          <span>・</span>
          <span>🪵 木材 ${rpg.wood ?? 12}</span>
          <span>・</span>
          <span>🌿 靈草 ${rpg.herbs || 0}</span>
        </div>
        ${rpg.bag.length === 0 ? `
          <div class="pavilion-item-card p-8 text-center space-y-2 my-auto">
            <div class="text-3xl">🎒</div>
            <div class="text-sm font-bold text-[#2B1A08]">行囊空空如也</div>
            <div class="text-xs text-[#6E4A1E]">前往「百寶商鋪」或探索地圖寶箱獲取神兵法寶吧！</div>
          </div>
        ` : `
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[42vh] overflow-y-auto pr-1">
            ${rpg.bag.map((itemId, idx) => {
              const it = RPG_ITEMS[itemId];
              if (!it) return "";
              const isEq = rpg.equipped[it.slot] === itemId;
              return `
                <div class="pavilion-item-card p-2.5 flex flex-col items-center text-center justify-between gap-1.5 ${isEq ? "ring-2 ring-[#4F8F69]" : ""}">
                  <div class="w-12 h-12 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE1BE] border border-[#C6993A]/55 flex items-center justify-center text-2xl shadow-inner">${it.icon}</div>
                  <div class="text-[10px] text-[#C68A1E] tracking-widest leading-none">${_getItemStars(it)}</div>
                  <div class="font-bold text-xs text-[#2B1A08] leading-tight">${it.name}</div>
                  <div class="text-[10px] text-[#5E472D] leading-snug line-clamp-2 min-h-[26px]">${it.desc}</div>
                  <button type="button" onclick="useOrEquipRpgItem(${idx})" class="w-full py-1.5 px-2 rounded-lg text-[11px] font-black transition ${isEq ? "bg-[#D9EFE1] text-[#1E5236] border border-[#5B9A73]" : "pavilion-jade-btn"}">
                    ${it.slot === "consumable" ? "服用／使用" : isEq ? "✓ 已裝備" : "立即裝備"}
                  </button>
                </div>
              `;
            }).join("")}
          </div>
        `}
        <div class="flex items-center justify-end gap-2 pt-2.5 border-t border-[#C6993A]/35">
          <button type="button" onclick="closeModal()" class="pavilion-jade-btn px-6 py-2 text-xs sm:text-sm font-black tracking-wider">確認返回</button>
        </div>
      </div>
    </div>
  `, { wide: true, title: "靈寶仙閣・角色狀態" });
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
          ${[["wood", "🪵 伐木修繕 (+木材)"], ["herb", "🌿 靈田採藥 (+靈草)"], ["study", "📚 藏經整理 (+修為)"], ["patrol", "🛡️ 山門巡邏 (+穩定度)"]].map(([k, lbl]) => `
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
  const yieldStrategies = {
    wood: () => { rpg.wood = (rpg.wood ?? 12) + d * 4; showToast(`🪵 弟子伐木歸來，獲得木材 +${d * 4}！`, "gold"); },
    herb: () => { rpg.herbs = (rpg.herbs || 0) + d; showToast(`🌿 弟子靈田採收，獲得靈草 +${d}！`, "gold"); },
    study: () => { addXp(d * 8, "弟子整理藏經閣心得"); showToast(`📚 弟子獻上單字筆記，修為 +${d * 8}！`, "gold"); },
    patrol: () => { state.user.sectStability = Math.min(100, (state.user.sectStability ?? 82) + d * 5); showToast(`🛡️ 弟子巡邏驅趕妖獸，宗門穩定度 +${d * 5}！`, "gold"); }
  };
  (yieldStrategies[job] || yieldStrategies.patrol)();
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
