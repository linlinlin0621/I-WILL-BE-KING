// =========================================================================
// PHASER 3 HAND-PAINTED 2D RPG ENGINE (True 4-Dir Sprite Sheets + Depth Layers)
// - Zero square background portraits on map/battle (100% transparent sprites)
// - True 4-direction walking + idle breathing/blinking Phaser animations
// - Y-depth sorting + foreground swaying bamboo occlusion + pond ripples + lantern glow
// - Hidden inspectable map objects + seamless indoor facility entry
// =========================================================================
window._phaserGame = null;
window._phaserActiveScene = null;
window._phaserBattleGame = null;
window._phaserBattleScene = null;

function destroyPhaserRpg() {
  if (window._phaserGame) {
    try { window._phaserGame.destroy(true); } catch (e) {}
    window._phaserGame = null;
    window._phaserActiveScene = null;
  }
}

function destroyPhaserBattle() {
  if (window._phaserBattleGame) {
    try { window._phaserBattleGame.destroy(true); } catch (e) {}
    window._phaserBattleGame = null;
    window._phaserBattleScene = null;
  }
}

function _loadPhaserImageSafe(scene, texKey, src, onReady) {
  if (!src) return;
  if (scene.textures.exists(texKey) && scene.textures.get(texKey).key !== "__MISSING") {
    onReady(texKey);
    return;
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    try {
      if (!scene.sys || !scene.sys.isActive()) return;
      if (!scene.textures.exists(texKey)) {
        scene.textures.addImage(texKey, img);
      }
      onReady(texKey);
    } catch (e) {}
  };
  img.src = src;
}

function _registerHandPaintedSheet(scene, texKey, spriteKey) {
  if (scene.textures.exists(texKey)) return;
  const canvas = getHandPaintedSpriteSheet(spriteKey);
  scene.textures.addSpriteSheet(texKey, canvas, { frameWidth: 128, frameHeight: 128 });
}

function _ensure4DirAnims(scene, texKey) {
  const dirs = ["down", "left", "right", "up"];
  dirs.forEach((d, row) => {
    const walkKey = `${texKey}_walk_${d}`;
    const idleKey = `${texKey}_idle_${d}`;
    if (!scene.anims.exists(walkKey)) {
      scene.anims.create({
        key: walkKey,
        frames: scene.anims.generateFrameNumbers(texKey, { frames: [row * 4 + 1, row * 4 + 0, row * 4 + 3, row * 4 + 2] }),
        frameRate: 8,
        repeat: -1
      });
    }
    if (!scene.anims.exists(idleKey)) {
      scene.anims.create({
        key: idleKey,
        frames: scene.anims.generateFrameNumbers(texKey, { frames: [row * 4 + 0, row * 4 + 2] }),
        frameRate: 2.2,
        repeat: -1
      });
    }
  });
}

function _createPropTextures(scene) {
  // Warm lantern glow halo
  if (!scene.textures.exists("lantern_glow")) {
    const c = document.createElement("canvas");
    c.width = 96; c.height = 96;
    const g = c.getContext("2d");
    const rad = g.createRadialGradient(48, 48, 4, 48, 48, 46);
    rad.addColorStop(0, "rgba(255, 224, 130, 0.72)");
    rad.addColorStop(0.45, "rgba(232, 180, 70, 0.25)");
    rad.addColorStop(1, "rgba(232, 180, 70, 0)");
    g.fillStyle = rad; g.fillRect(0, 0, 96, 96);
    scene.textures.addCanvas("lantern_glow", c);
  }
  // Swaying foreground bamboo cluster (for natural depth occlusion!)
  if (!scene.textures.exists("fg_bamboo")) {
    const c = document.createElement("canvas");
    c.width = 120; c.height = 140;
    const g = c.getContext("2d");
    g.lineCap = "round"; g.lineJoin = "round";
    // Stalks
    for (const [sx, w, col] of [[38, 9, "#355E42"], [58, 11, "#4F7D5A"], [78, 8, "#2C4F37"]]) {
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(sx, 136); g.quadraticCurveTo(sx + 6, 70, sx + 12, 14); g.stroke();
      g.strokeStyle = "#8BB88B"; g.lineWidth = 2;
      for (const ny of [44, 78, 110]) { g.beginPath(); g.moveTo(sx - 4, ny); g.lineTo(sx + 10, ny); g.stroke(); }
    }
    // Lush painted leaves
    for (const [lx, ly, ang, col] of [
      [34, 34, -0.5, "#4F7D5A"], [62, 24, 0.3, "#6A9E72"], [86, 40, 0.6, "#3C6B49"],
      [48, 56, -0.35, "#6A9E72"], [76, 62, 0.45, "#4F7D5A"], [28, 66, -0.7, "#3C6B49"]
    ]) {
      g.save(); g.translate(lx, ly); g.rotate(ang);
      g.fillStyle = col; g.strokeStyle = "#1C3B2B"; g.lineWidth = 1.8;
      g.beginPath(); g.ellipse(0, 0, 22, 6.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.restore();
    }
    scene.textures.addCanvas("fg_bamboo", c);
  }
  // Qi dot & mist puff
  if (!scene.textures.exists("qi_dot")) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xe8c670, 1); g.fillCircle(4, 4, 4);
    g.generateTexture("qi_dot", 8, 8);
  }
  if (!scene.textures.exists("mist_puff")) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xfaf6ee, 0.18); g.fillCircle(52, 52, 50);
    g.generateTexture("mist_puff", 104, 104);
  }
  if (!scene.textures.exists("petal_dot")) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffb7c5, 0.9); g.fillEllipse(6, 4, 10, 6);
    g.generateTexture("petal_dot", 12, 8);
  }
  if (!scene.textures.exists("firefly_dot")) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xd9ff70, 0.95); g.fillCircle(4, 4, 4);
    g.generateTexture("firefly_dot", 8, 8);
  }
  if (!scene.textures.exists("waterfall_drop")) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xdaf6ff, 0.65); g.fillRoundedRect(0, 0, 4, 22, 2);
    g.generateTexture("waterfall_drop", 4, 22);
  }
}

const _PhaserBaseScene = (typeof Phaser !== 'undefined' && Phaser.Scene) ? Phaser.Scene : class {};
class XianxiaWorldScene extends _PhaserBaseScene {
  constructor() {
    super("WorldScene");
  }

  preload() {
    // Loaded via native HTML Image -> textures.addImage in create() so base64 & GitHub URLs never show __MISSING!
  }

  create() {
    window._phaserActiveScene = this;
    const rpg = ensureRpgState();
    const u = state.user;
    const mapDef = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
    const worldW = 1376;
    const worldH = 768;
    // One authoritative coordinate system for the 24x16 authored map grid.
    // Background artwork is displayed at 16:9; map cells are intentionally
    // non-square so all world objects stay aligned to the same logical grid.
    const cellW = worldW / RPG_W;
    const cellH = worldH / RPG_H;
    const mapX = (tileX) => tileX * cellW;
    const mapY = (tileY) => tileY * cellH;
    const mapWidth = (tiles) => tiles * cellW;
    const mapHeight = (tiles) => tiles * cellH;

    this.physics.world.setBounds(44, 52, worldW - 88, worldH - 104);
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.fadeIn(320, 12, 24, 18);

    _createPropTextures(this);

    // Register transparent hand-painted sprite sheets
    const heroTex = "hp_breed_" + (u.breedId || "orange");
    const petTex = "hp_pet_" + (u.petId || "turtle");
    _registerHandPaintedSheet(this, heroTex, "breed_" + (u.breedId || "orange"));
    _registerHandPaintedSheet(this, petTex, "pet_" + (u.petId || "turtle"));
    _ensure4DirAnims(this, heroTex);
    _ensure4DirAnims(this, petTex);

    // 1. Background Layer: Official Hand-Painted Art (Beidan Sect evolves Lv.1 -> Lv.4!)
    const sectLv = Math.max(1, Math.min(4, rpg.sectLevel || 1));
    const bgKey = mapDef.id === "bedsheet_sect" ? `map_bedsheet_${sectLv}`
      : mapDef.id === "sect_hall_indoor" ? "map_hall_indoor"
      : mapDef.id === "library_indoor" ? "map_library_indoor"
      : mapDef.id === "adventure_forest" ? "map_forest"
      : mapDef.id === "spider_cave" ? "map_cave"
      : "map_duoshi";
    const bgSrcMap = {
      map_duoshi: ASSETS.mapDuoshi,
      map_bedsheet_1: ASSETS.mapBedsheetLv1,
      map_bedsheet_2: ASSETS.mapBedsheetLv2,
      map_bedsheet_3: ASSETS.mapBedsheetLv3,
      map_bedsheet_4: ASSETS.mapBedsheetLv4,
      map_hall_indoor: ASSETS.mapHallIndoor,
      map_library_indoor: ASSETS.mapLibraryIndoor,
      map_forest: ASSETS.mapForest,
      map_cave: ASSETS.mapCave
    };
    this.add.rectangle(worldW / 2, worldH / 2, worldW, worldH, 0x1e3528).setDepth(-101);
    _loadPhaserImageSafe(this, bgKey, bgSrcMap[bgKey] || ASSETS.mapDuoshi, (k) => {
      this.add.image(worldW / 2, worldH / 2, k).setDisplaySize(worldW, worldH).setDepth(-100);
    });
    if (typeof SoundEngine !== "undefined" && SoundEngine.playBgm) {
      const mood = mapDef.theme === "indoor" ? "indoor" : mapDef.theme === "cave" ? "battle" : "sect";
      SoundEngine.playBgm(mood);
    }

    // 1B. Animated Butterflies, Fireflies, Cherry Petals & Waterfall Shimmer
    if (mapDef.theme !== "indoor" && mapDef.theme !== "cave") {
      // Drifting sakura petals
      this.add.particles(0, 0, "petal_dot", {
        x: { min: 0, max: worldW }, y: -10,
        speedX: { min: 14, max: 32 }, speedY: { min: 22, max: 44 },
        rotate: { min: 0, max: 360 }, scale: { start: 0.9, end: 0.45 },
        alpha: { start: 0.85, end: 0 }, lifespan: 6200, frequency: 340
      }).setDepth(925);
      // Fluttering butterflies
      for (const [bx, by] of [[320, 420], [980, 360], [680, 560]]) {
        const bf = this.add.text(bx, by, "🦋", { fontSize: "16px" }).setDepth(910);
        this.tweens.add({ targets: bf, x: bx + 95, y: by - 45, duration: 3200 + Math.random() * 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.tweens.add({ targets: bf, scaleX: 0.55, duration: 220, yoyo: true, repeat: -1 });
      }
      // Waterfall shimmer on Duoshi & Beidan Sect
      const wfX = mapDef.id === "duoshi_sect" ? 1270 : 1245;
      this.add.particles(wfX, 260, "waterfall_drop", {
        x: { min: -18, max: 18 }, speedY: { min: 70, max: 120 },
        alpha: { start: 0.7, end: 0 }, lifespan: 1100, frequency: 90
      }).setDepth(15);
    }
    if (mapDef.theme === "forest" || mapDef.theme === "cave") {
      // Glowing fireflies
      this.add.particles(0, 0, "firefly_dot", {
        x: { min: 60, max: worldW - 60 }, y: { min: 80, max: worldH - 80 },
        speedX: { min: -18, max: 18 }, speedY: { min: -18, max: 18 },
        scale: { start: 0.85, end: 0.1 }, alpha: { start: 0.9, end: 0 },
        lifespan: 2800, frequency: 180
      }).setDepth(928);
    }

    // 2. Environmental Animation: Animated Pond Water Ripples (Beidan Sect top-right pond)
    if (mapDef.id === "bedsheet_sect") {
      for (const [rx, ry, delay] of [[1065, 225, 0], [1120, 200, 700], [1030, 255, 1300]]) {
        const rip = this.add.ellipse(rx, ry, 28, 12, 0xe8f7f2, 0).setStrokeStyle(1.8, 0xd8f3ea, 0.75).setDepth(5);
        this.tweens.add({ targets: rip, scaleX: 2.3, scaleY: 2.1, alpha: 0, duration: 2200, delay, repeat: -1 });
      }
    }

    // 3. Environmental Animation: Warm Flickering Lantern Halos
    const lanternPos = mapDef.id === "duoshi_sect"
      ? [[410, 320], [970, 320], [580, 580], [800, 580], [1160, 290]]
      : mapDef.id === "bedsheet_sect"
        ? [[260, 200], [470, 200], [175, 420], [1135, 515], [610, 680]]
        : mapDef.id === "spider_cave"
          ? [[330, 260], [590, 210], [1165, 430], [1080, 240]]
          : [[470, 250], [810, 220], [380, 500]];
    for (const [lx, ly] of lanternPos) {
      const glow = this.add.image(lx, ly, "lantern_glow").setDepth(900).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.75);
      this.tweens.add({ targets: glow, scale: 1.22, alpha: 0.42, duration: 1300 + Math.random() * 600, yoyo: true, repeat: -1 });
    }

    // 4. Buildings (Physics Colliders + Scroll Plaques)
    this.obstacles = this.physics.add.staticGroup();
    this.interactables = [];

    for (const b of mapDef.buildings) {
      const bx = mapX(b.x + b.w / 2);
      const by = mapY(b.y + b.h / 2);
      const bw = mapWidth(b.w);
      const bh = mapHeight(b.h);
      const collider = this.add.rectangle(bx, by, bw, bh, 0x000000, 0);
      this.physics.add.existing(collider, true);
      this.obstacles.add(collider);

      const plaqueW = Math.max(106, b.label.length * 14);
      this.add.rectangle(bx, by + bh / 2 + 8, plaqueW, 24, 0xfaf6ee, 0.92)
        .setStrokeStyle(1.5, 0x8c6429, 0.95).setDepth(850);
      this.add.text(bx, by + bh / 2 + 8, b.label, {
        fontFamily: "Noto Serif TC, serif", fontSize: "12px", fontStyle: "bold", color: "#1C3B2B"
      }).setOrigin(0.5).setDepth(851);

      if (b.action) {
        this.interactables.push({ type: "building", x: bx, y: by + bh / 2 + 28, prompt: `進入 ${b.label}`, data: b });
      }
    }

    // 5. Foreground/Midground Swaying Bamboo Clusters (Y-sorted so player walks behind them!)
    const bambooSpots = mapDef.id === "spider_cave" ? [] : [[210, 520], [1160, 540], [340, 290], [1040, 310]];
    for (const [tx, ty] of bambooSpots) {
      const bTree = this.add.image(tx, ty, "fg_bamboo").setOrigin(0.5, 0.92).setDepth(ty + 18);
      this.tweens.add({ targets: bTree, angle: { from: -2.4, to: 2.4 }, duration: 2400 + Math.random() * 800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }

    // 6. Hidden Inspectable Map Props (香爐祈福 / 靈碑參悟 / 蓮池靜心 / 神秘被單)
    const secrets = mapDef.id === "duoshi_sect"
      ? [{ id: "sec_incense", x: 688, y: 295, icon: "🪔", label: "主殿香爐", msg: "上香祈福！靈氣微微湧動（+5 修為）", xp: 5 }]
      : mapDef.id === "bedsheet_sect"
        ? [{ id: "sec_pond", x: 1030, y: 315, icon: "🪷", label: "洞府蓮池", msg: "靜心觀蓮，感覺背單字更專注了（+5 修為）", xp: 5 }]
        : mapDef.id === "adventure_forest"
          ? [{ id: "sec_blanket", x: 260, y: 410, icon: "🛏️", label: "神秘備用被單", msg: "在竹林裡撿到王小胖藏的私房靈石！（+15 靈石）", stones: 15 }]
          : [{ id: "sec_altar", x: 1050, y: 310, icon: "🔮", label: "古廟靈晶", msg: "觸碰古廟靈晶，獲得遠古靈氣（+10 修為）", xp: 10 }];
    for (const sc of secrets) {
      const sIcon = this.add.text(sc.x, sc.y, sc.icon, { fontSize: "22px" }).setOrigin(0.5).setDepth(sc.y);
      this.tweens.add({ targets: sIcon, y: sc.y - 4, duration: 1300, yoyo: true, repeat: -1 });
      this.interactables.push({ type: "secret", x: sc.x, y: sc.y, prompt: `調查 ${sc.label}`, data: sc });
    }

    // 7. Portals
    for (const p of mapDef.portals) {
      const px = mapX(p.x);
      const py = mapY(p.y);
      const ring = this.add.circle(px, py, 24, 0xe8c670, 0.24).setStrokeStyle(2, 0xe8c670, 0.95).setDepth(10);
      this.tweens.add({ targets: ring, scale: 1.22, alpha: 0.55, duration: 900, yoyo: true, repeat: -1 });
      this.add.text(px, py - 32, p.label, {
        fontFamily: "Noto Sans TC, sans-serif", fontSize: "12px", fontStyle: "bold", color: "#FAF6EE",
        backgroundColor: "rgba(19,40,29,0.86)", padding: { x: 7, y: 3 }
      }).setOrigin(0.5).setDepth(852);
      this.interactables.push({ type: "portal", x: px, y: py, prompt: p.label, data: p });
    }

    // 8. Chests / Spiritual Herbs
    for (const c of mapDef.chests) {
      if ((rpg.openedChests || []).includes(c.id)) continue;
      const cx = mapX(c.x);
      const cy = mapY(c.y);
      const icon = this.add.text(cx, cy, c.herb ? "🌿" : "🎁", { fontSize: "28px" }).setOrigin(0.5).setDepth(cy);
      this.tweens.add({ targets: icon, y: cy - 6, duration: 1100, yoyo: true, repeat: -1 });
      this.add.text(cx, cy - 24, c.label, {
        fontFamily: "Noto Sans TC, sans-serif", fontSize: "11px", fontStyle: "bold", color: "#FAF6EE",
        backgroundColor: "rgba(19,40,29,0.82)", padding: { x: 5, y: 2 }
      }).setOrigin(0.5).setDepth(852);
      this.interactables.push({ type: "chest", x: cx, y: cy, prompt: `開啟／採集 ${c.label}`, data: c, sprite: icon });
    }

    // 9. Transparent Hand-Painted Animated NPCs (with natural idle breathing/blinking!)
    for (const n of mapDef.npcs) {
      const nx = mapX(n.x);
      const ny = mapY(n.y);
      const nTex = "hp_npc_" + n.id;
      _registerHandPaintedSheet(this, nTex, "npc_" + n.id);
      _ensure4DirAnims(this, nTex);
      const sp = this.add.sprite(nx, ny, nTex, 0).setDisplaySize(72, 72).setOrigin(0.5, 0.85).setDepth(ny);
      sp.play(`${nTex}_idle_down`);
      this.add.text(nx, ny - 64, n.name, {
        fontFamily: "Noto Serif TC, serif", fontSize: "11px", fontStyle: "bold", color: "#FAF6EE",
        backgroundColor: "rgba(19,40,29,0.85)", padding: { x: 6, y: 2 }
      }).setOrigin(0.5).setDepth(855);

      const hasQ = RPG_QUEST_DEFS.some(q => q.npc === n.id && (rpg.quests[q.id] === "available" || (rpg.quests[q.id] === "active" && getQuestProgress(q) >= q.target)));
      if (hasQ) {
        const qBadge = this.add.text(nx + 28, ny - 64, "!", {
          fontSize: "13px", fontStyle: "bold", color: "#13281D", backgroundColor: "#E8C670", padding: { x: 5, y: 1 }
        }).setOrigin(0.5).setDepth(856);
        this.tweens.add({ targets: qBadge, y: ny - 71, duration: 580, yoyo: true, repeat: -1 });
      }
      this.interactables.push({ type: "npc", x: nx, y: ny, prompt: `與 ${n.name} 對話`, data: n });
    }

    // 10. Transparent Hand-Painted Animated Monsters
    for (const m of mapDef.monsters) {
      const mx = m.x * 57;
      const my = m.y * 48;
      const mTex = "hp_mon_" + m.id;
      _registerHandPaintedSheet(this, mTex, "mon_" + m.id);
      _ensure4DirAnims(this, mTex);
      const msp = this.add.sprite(mx, my, mTex, 0).setDisplaySize(74, 74).setOrigin(0.5, 0.85).setDepth(my);
      msp.play(`${mTex}_walk_down`);
      this.tweens.add({ targets: msp, x: mx + 32, duration: 1700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.add.text(mx, my - 64, m.name, {
        fontFamily: "Noto Sans TC, sans-serif", fontSize: "11px", fontStyle: "bold", color: "#FAF6EE",
        backgroundColor: "rgba(107,82,110,0.9)", padding: { x: 6, y: 2 }
      }).setOrigin(0.5).setDepth(855);
      this.interactables.push({ type: "monster", x: mx, y: my, prompt: `⚔️ 迎戰 ${m.name}`, data: m, sprite: msp });
    }

    // 11. Player Hero & Pet (True 4-Direction Walking + Idle Sprite Sheets!)
    const startX = Math.max(cellW, Math.min(worldW - cellW, mapX((rpg.x || 600) / 40)));
    const startY = Math.max(cellH, Math.min(worldH - cellH, mapY((rpg.y || 360) / 40)));

    this.heroTex = heroTex;
    this.petTex = petTex;
    this.facing = "down";

    this.petSprite = this.add.sprite(startX - 48, startY + 6, petTex, 0).setDisplaySize(52, 52).setOrigin(0.5, 0.85);
    this.petSprite.play(`${petTex}_idle_down`);

    this.player = this.physics.add.sprite(startX, startY, heroTex, 0).setDisplaySize(72, 72).setOrigin(0.5, 0.85);
    this.player.setCollideWorldBounds(true);
    this.player.play(`${heroTex}_idle_down`);
    if (this.player.body) {
      this.player.body.setSize(48, 36);
      this.player.body.setOffset(40, 82);
    }
    this.physics.add.collider(this.player, this.obstacles);

    this.playerLabel = this.add.text(startX, startY - 66, state.user.daoTitle || "宗主", {
      fontFamily: "Noto Serif TC, serif", fontSize: "11px", fontStyle: "bold", color: "#E8C670",
      backgroundColor: "rgba(19,40,29,0.88)", padding: { x: 6, y: 2 }
    }).setOrigin(0.5).setDepth(860);

    // 12. Camera Follow + Drifting Cloud Mist & Golden Qi Particles
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.add.particles(0, 0, "mist_puff", {
      x: { min: -60, max: worldW + 60 },
      y: { min: 40, max: worldH - 40 },
      speedX: { min: 8, max: 18 },
      scale: { start: 1.5, end: 2.4 },
      alpha: { start: 0, end: 0.2, ease: "Sine.easeInOut" },
      lifespan: 7500,
      frequency: 720
    }).setDepth(920);
    this.add.particles(0, 0, "qi_dot", {
      x: { min: 0, max: worldW },
      y: { min: 0, max: worldH },
      speedY: { min: -20, max: -6 },
      speedX: { min: -12, max: 16 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 0.6, end: 0 },
      lifespan: 3600,
      frequency: 160
    }).setDepth(930);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys("W,A,S,D,E,SPACE");
  }

  update() {
    if (!this.player || !this.player.body) return;
    if (document.querySelector("#modalOverlay:not(.hidden)")) {
      this.player.setVelocity(0);
      this.player.play(`${this.heroTex}_idle_${this.facing}`, true);
      return;
    }

    let vx = window._rpgPadDir?.dx || 0;
    let vy = window._rpgPadDir?.dy || 0;
    if (this.cursors.left.isDown || this.wasd.A.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.wasd.D.isDown) vx += 1;
    if (this.cursors.up.isDown || this.wasd.W.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.wasd.S.isDown) vy += 1;

    const speed = 240;
    const isMoving = vx !== 0 || vy !== 0;
    if (isMoving) {
      const len = Math.hypot(vx, vy);
      vx = (vx / len) * speed;
      vy = (vy / len) * speed;
      this.player.setVelocity(vx, vy);
      if (Math.abs(vx) > Math.abs(vy)) this.facing = vx < 0 ? "left" : "right";
      else this.facing = vy < 0 ? "up" : "down";
      this.player.play(`${this.heroTex}_walk_${this.facing}`, true);
      this.petSprite.play(`${this.petTex}_walk_${this.facing}`, true);
    } else {
      this.player.setVelocity(0);
      this.player.play(`${this.heroTex}_idle_${this.facing}`, true);
      this.petSprite.play(`${this.petTex}_idle_${this.facing}`, true);
    }

    // Dynamic Y-depth sorting so player naturally walks behind bamboo/NPCs!
    this.player.setDepth(this.player.y);
    this.petSprite.setDepth(this.petSprite.y);

    const offMap = { down: [0, -44], up: [0, 44], left: [48, 4], right: [-48, 4] };
    const [ox, oy] = offMap[this.facing] || [0, -44];
    this.petSprite.x += (this.player.x + ox - this.petSprite.x) * 0.09;
    this.petSprite.y += (this.player.y + oy - this.petSprite.y) * 0.09;

    this.playerLabel.setPosition(this.player.x, this.player.y - 66);

    const rpg = ensureRpgState();
    rpg.x = Math.round(this.player.x / 1.43);
    rpg.y = Math.round(this.player.y / 1.2);

    this.nearest = this._getNearest();
    const promptEl = document.getElementById("rpgInteractPrompt");
    if (promptEl) {
      if (this.nearest) {
        promptEl.textContent = `[E / 空白鍵] ${this.nearest.prompt}`;
        promptEl.classList.remove("hidden");
      } else {
        promptEl.classList.add("hidden");
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.wasd.E) || Phaser.Input.Keyboard.JustDown(this.wasd.SPACE)) {
      this.triggerNearestInteract();
    }
  }

  _getNearest() {
    let best = null, bestD = 94;
    for (const item of this.interactables) {
      const ix = item.sprite ? item.sprite.x : item.x;
      const iy = item.sprite ? item.sprite.y : item.y;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, ix, iy);
      if (d < bestD) { bestD = d; best = item; }
    }
    return best;
  }

  triggerNearestInteract() {
    const target = this.nearest || this._getNearest();
    if (!target) {
      showToast("請移動到 NPC、建築門口、香爐、寶箱或妖獸附近再互動！");
      return;
    }
    const rpg = ensureRpgState();
    if (target.type === "portal") {
      SoundEngine.flip();
      this.cameras.main.fadeOut(250, 12, 24, 18);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        rpg.mapId = target.data.targetMap;
        rpg.x = target.data.tx * 40;
        rpg.y = target.data.ty * 40;
        if (!rpg.visitedMaps.includes(rpg.mapId)) rpg.visitedMaps.push(rpg.mapId);
        saveState();
        showToast(`抵達【${RPG_MAPS[rpg.mapId].name}】`);
        this.scene.restart();
        const hdr = document.getElementById("rpgMapNameHeader");
        if (hdr) hdr.textContent = `🗺️ ${RPG_MAPS[rpg.mapId].name}`;
      });
    } else if (target.type === "npc") {
      openNpcDialogue(target.data.id);
    } else if (target.type === "building") {
      SoundEngine.click();
      eval(target.data.action);
    } else if (target.type === "monster") {
      SoundEngine.dramaSting();
      startTrialBattle(target.data.id);
    } else if (target.type === "secret") {
      const sc = target.data;
      rpg.foundSecrets = rpg.foundSecrets || [];
      if (rpg.foundSecrets.includes(sc.id)) {
        showToast(`✨ ${sc.label}：今日已探索過囉！`);
      } else {
        rpg.foundSecrets.push(sc.id);
        if (sc.xp) addXp(sc.xp, `探索秘景【${sc.label}】`);
        if (sc.stones) rpg.spiritStones = (rpg.spiritStones || 0) + sc.stones;
        SoundEngine.xp();
        saveState();
        showToast(`✨ ${sc.msg}`, "gold");
      }
    } else if (target.type === "chest") {
      SoundEngine.xp();
      const c = target.data;
      rpg.openedChests.push(c.id);
      rpg.spiritStones = (rpg.spiritStones || 0) + (c.stones || 0);
      if (c.herb) rpg.herbs = (rpg.herbs || 0) + c.herb;
      if (c.item) rpg.bag.push(c.item);
      if (target.sprite) target.sprite.destroy();
      this.interactables = this.interactables.filter(x => x !== target);
      saveState();
      const itemLabel = c.item && RPG_ITEMS[c.item] ? ` + ${RPG_ITEMS[c.item].icon} ${RPG_ITEMS[c.item].name}` : "";
      const herbLabel = c.herb ? ` + 🌿 靈草x${c.herb}` : "";
      showToast(`✨ 開啟 ${c.label}：靈石 +${c.stones}${herbLabel}${itemLabel}`, "gold");
    }
  }
}

// Independent Phaser 3 BattleScene (Transparent Hand-Painted Animated Sprites!)
class XianxiaBattleScene extends _PhaserBaseScene {
  constructor() {
    super("BattleScene");
  }

  preload() {}

  create() {
    window._phaserBattleScene = this;
    if (typeof SoundEngine !== "undefined" && SoundEngine.playBgm) SoundEngine.playBgm("battle");
    const t = state.trial;
    const u = state.user;
    const monster = MONSTERS.find(m => m.id === t.monsterId) || MONSTERS[0];
    const w = 820, h = 250;

    this.add.rectangle(w / 2, h / 2, w, h, 0x16241d).setDepth(-101);
    _loadPhaserImageSafe(this, "bg_trial", ASSETS.trialBg, (k) => {
      this.add.image(w / 2, h / 2, k).setDisplaySize(w, h).setAlpha(0.88).setDepth(-100);
    });
    this.add.rectangle(w / 2, h / 2, w, h, 0x131e18, 0.3);
    _createPropTextures(this);

    const heroTex = "hp_breed_" + (u.breedId || "orange");
    const petTex = "hp_pet_" + (u.petId || "turtle");
    const monTex = "hp_mon_" + monster.id;
    _registerHandPaintedSheet(this, heroTex, "breed_" + (u.breedId || "orange"));
    _registerHandPaintedSheet(this, petTex, "pet_" + (u.petId || "turtle"));
    _registerHandPaintedSheet(this, monTex, "mon_" + monster.id);
    _ensure4DirAnims(this, heroTex);
    _ensure4DirAnims(this, petTex);
    _ensure4DirAnims(this, monTex);

    this.heroTex = heroTex;
    this.petTex = petTex;
    this.monTex = monTex;

    this.petSp = this.add.sprite(118, 174, petTex, 8).setDisplaySize(76, 76);
    this.heroSp = this.add.sprite(215, 160, heroTex, 8).setDisplaySize(112, 112);
    this.bossSp = this.add.sprite(615, 154, monTex, 4).setDisplaySize(124, 124);

    this.petSp.play(`${petTex}_idle_right`);
    this.heroSp.play(`${heroTex}_idle_right`);
    this.bossSp.play(`${monTex}_walk_left`);

    this.add.particles(0, 0, "qi_dot", {
      x: { min: 0, max: w }, y: { min: 20, max: h - 20 },
      speedY: { min: -16, max: -5 }, scale: { start: 0.55, end: 0 },
      alpha: { start: 0.45, end: 0 }, lifespan: 2400, frequency: 200
    });
  }

  playHeroAttack(skillId) {
    if (!this.heroSp || !this.bossSp) return;
    const atkActor = skillId === "pet" ? this.petSp : this.heroSp;
    const origX = atkActor.x;
    atkActor.play(skillId === "pet" ? `${this.petTex}_walk_right` : `${this.heroTex}_walk_right`, true);
    this.tweens.add({
      targets: atkActor,
      x: 500,
      duration: 210,
      ease: "Power2",
      yoyo: true,
      onYoyo: () => {
        const burst = this.add.particles(this.bossSp.x, this.bossSp.y, "qi_dot", {
          speed: { min: 90, max: 250 },
          scale: { start: 1.3, end: 0 },
          tint: skillId === "pet" ? 0x70d6ff : skillId === "heal" ? 0xff9f43 : 0xe8c670,
          lifespan: 480, quantity: 20, emitting: false
        });
        burst.explode(20);
        this.bossSp.setTintFill(0xffffff);
        this.time.delayedCall(120, () => { if (this.bossSp) this.bossSp.clearTint(); });
        this.tweens.add({ targets: this.bossSp, x: 648, duration: 80, yoyo: true, repeat: 2 });
        this.cameras.main.shake(160, 0.012);
      },
      onComplete: () => {
        atkActor.x = origX;
        atkActor.play(skillId === "pet" ? `${this.petTex}_idle_right` : `${this.heroTex}_idle_right`, true);
      }
    });
  }

  playBossAttack() {
    if (!this.heroSp || !this.bossSp) return;
    this.tweens.add({
      targets: this.bossSp,
      x: 320,
      duration: 220,
      ease: "Power2",
      yoyo: true,
      onYoyo: () => {
        this.heroSp.setTintFill(0xff6b6b);
        this.time.delayedCall(140, () => { if (this.heroSp) this.heroSp.clearTint(); });
        this.tweens.add({ targets: this.heroSp, x: 185, duration: 80, yoyo: true, repeat: 2 });
        this.cameras.main.shake(180, 0.015);
      }
    });
  }

  playBossDefeat() {
    if (!this.bossSp) return;
    this.tweens.add({
      targets: this.bossSp,
      angle: 32, y: 200, alpha: 0.2,
      duration: 620, ease: "Power2"
    });
  }
}

function startPhaserRpgWorld() {
  const container = document.getElementById("phaserWorldMount");
  if (!container) return;
  if (typeof Phaser === "undefined") {
    container.innerHTML = `<canvas id="rpgWorldCanvas" width="840" height="470" class="w-full h-full block"></canvas>`;
    startRpgWorld();
    return;
  }
  destroyPhaserRpg();
  const config = {
    type: Phaser.AUTO,
    parent: "phaserWorldMount",
    width: 1376,
    height: 768,
    backgroundColor: "#13281D",
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, expandParent: false },
    render: { antialias: true, pixelArt: false },
    physics: { default: "arcade", arcade: { gravity: { y: 0 }, debug: false } },
    scene: [XianxiaWorldScene]
  };
  window._phaserGame = new Phaser.Game(config);
}

function startPhaserBattleScene() {
  const container = document.getElementById("phaserBattleMount");
  if (!container || typeof Phaser === "undefined") return;
  destroyPhaserBattle();
  const config = {
    type: Phaser.AUTO,
    parent: "phaserBattleMount",
    width: 820,
    height: 250,
    backgroundColor: "#131E18",
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, pixelArt: false },
    scene: [XianxiaBattleScene]
  };
  window._phaserBattleGame = new Phaser.Game(config);
}
