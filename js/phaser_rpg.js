// =========================================================================
// PHASER 3 HAND-PAINTED 2D RPG ENGINE
// - Direct mouse/touch click on ALL building plaques, NPCs, portals, chests & monsters
// - Smooth mouse/touch drag camera panning to inspect the entire map freely
// - Reliable global WASD + Arrow key movement (no canvas click-focus needed!)
// - Cover/Selection painted art style on main worlds + Parallel World (築基期) Easter Egg
// - Clean official maps (NO extra procedural bamboo), with subtle petals/butterflies/water/lantern FX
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

// Create a soft-feathered edge texture from a loaded portrait so it blends naturally into the map without a harsh square box or metal frame
function _makeSoftCutoutTexture(scene, rawKey, outKey, keepAlpha) {
  if (scene.textures.exists(outKey) || !scene.textures.exists(rawKey)) return;
  const srcImg = scene.textures.get(rawKey).getSourceImage();
  if (!srcImg) return;
  const size = 160;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const g = c.getContext("2d");
  if (keepAlpha) {
    g.drawImage(srcImg, 0, 0, size, size);
  } else {
    g.save();
    g.beginPath();
    g.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
    g.clip();
    g.drawImage(srcImg, 0, 0, size, size);
    g.restore();
    // Soft feathering around edge so it melts naturally into the painted scene
    g.globalCompositeOperation = "destination-in";
    const rad = g.createRadialGradient(size / 2, size / 2, size * 0.34, size / 2, size / 2, size * 0.48);
    rad.addColorStop(0, "rgba(0,0,0,1)");
    rad.addColorStop(0.82, "rgba(0,0,0,0.92)");
    rad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rad;
    g.fillRect(0, 0, size, size);
  }
  scene.textures.addCanvas(outKey, c);
}

function _createPropTextures(scene) {
  if (!scene.textures.exists("lantern_glow")) {
    const c = document.createElement("canvas");
    c.width = 96; c.height = 96;
    const g = c.getContext("2d");
    const rad = g.createRadialGradient(48, 48, 4, 48, 48, 46);
    rad.addColorStop(0, "rgba(255, 224, 130, 0.7)");
    rad.addColorStop(0.45, "rgba(232, 180, 70, 0.22)");
    rad.addColorStop(1, "rgba(232, 180, 70, 0)");
    g.fillStyle = rad; g.fillRect(0, 0, 96, 96);
    scene.textures.addCanvas("lantern_glow", c);
  }
  if (!scene.textures.exists("qi_dot")) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xe8c670, 1); g.fillCircle(4, 4, 4);
    g.generateTexture("qi_dot", 8, 8);
  }
  if (!scene.textures.exists("mist_puff")) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xfaf6ee, 0.16); g.fillCircle(52, 52, 50);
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

const _PhaserBaseScene = (typeof Phaser !== "undefined" && Phaser.Scene) ? Phaser.Scene : class {};

class XianxiaWorldScene extends _PhaserBaseScene {
  constructor() {
    super("WorldScene");
  }

  preload() {
    const u = state.user;
    const texMap = {
      map_duoshi: ASSETS.mapDuoshi,
      map_bedsheet_1: ASSETS.mapBedsheetLv1,
      map_bedsheet_2: ASSETS.mapBedsheetLv2,
      map_bedsheet_3: ASSETS.mapBedsheetLv3,
      map_bedsheet_4: ASSETS.mapBedsheetLv4,
      map_hall_indoor: ASSETS.mapHallIndoor,
      map_library_indoor: ASSETS.mapLibraryIndoor,
      map_forest: ASSETS.mapForest,
      map_cave: ASSETS.mapCave,
      raw_hero: getBreed(u.charId, u.breedId).img,
      raw_pet: (PETS.find(p => p.id === u.petId) || PETS[0]).img
    };
    (typeof NPCS !== "undefined" ? NPCS : []).forEach(n => { texMap["raw_npc_" + n.id] = n.img; });
    (typeof MONSTERS !== "undefined" ? MONSTERS : []).forEach(m => { texMap["raw_mon_" + m.id] = m.img; });
    for (const [k, src] of Object.entries(texMap)) {
      if (src && !this.textures.exists(k)) this.load.image(k, src);
    }
  }

  create() {
    window._phaserActiveScene = this;
    const rpg = ensureRpgState();
    const u = state.user;
    const mapDef = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
    const isParallel = mapDef.id === "parallel_world";
    const worldW = 1376;
    const worldH = 768;

    this.isParallel = isParallel;
    this.physics.world.setBounds(44, 52, worldW - 88, worldH - 104);
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.fadeIn(300, 12, 24, 18);

    _createPropTextures(this);

    // Prepare textures: Main worlds use Cover/Selection painted art (soft cutout / transparent PNG);
    // Parallel World (築基期彩蛋) uses our 4-direction chibi vector sprite sheets!
    const isTransparentCatKing = u.charId === "cat" && (u.breedId || "orange") === "orange";
    _makeSoftCutoutTexture(this, "raw_hero", "art_hero", isTransparentCatKing);
    _makeSoftCutoutTexture(this, "raw_pet", "art_pet", false);
    (typeof NPCS !== "undefined" ? NPCS : []).forEach(n => _makeSoftCutoutTexture(this, "raw_npc_" + n.id, "art_npc_" + n.id, false));
    (typeof MONSTERS !== "undefined" ? MONSTERS : []).forEach(m => _makeSoftCutoutTexture(this, "raw_mon_" + m.id, "art_mon_" + m.id, false));

    if (isParallel) {
      this.heroTex = "hp_breed_" + (u.breedId || "orange");
      this.petTex = "hp_pet_" + (u.petId || "turtle");
      _registerHandPaintedSheet(this, this.heroTex, "breed_" + (u.breedId || "orange"));
      _registerHandPaintedSheet(this, this.petTex, "pet_" + (u.petId || "turtle"));
      _ensure4DirAnims(this, this.heroTex);
      _ensure4DirAnims(this, this.petTex);
    }

    // 1. Background Layer: Official Hand-Painted Art
    const sectLv = Math.max(1, Math.min(4, rpg.sectLevel || 1));
    const bgKey = mapDef.id === "bedsheet_sect" ? `map_bedsheet_${sectLv}`
      : mapDef.id === "sect_hall_indoor" ? "map_hall_indoor"
      : mapDef.id === "library_indoor" ? "map_library_indoor"
      : mapDef.id === "adventure_forest" ? "map_forest"
      : mapDef.id === "spider_cave" ? "map_cave"
      : isParallel ? "map_bedsheet_2"
      : "map_duoshi";
    const bgImg = this.add.image(worldW / 2, worldH / 2, bgKey).setDisplaySize(worldW, worldH).setDepth(-100);
    if (isParallel) bgImg.setTint(0xd8c4ff); // Dreamy parallel-universe hue

    if (typeof SoundEngine !== "undefined" && SoundEngine.playBgm) {
      const mood = mapDef.theme === "indoor" ? "indoor" : mapDef.theme === "cave" ? "battle" : "sect";
      SoundEngine.playBgm(mood);
    }

    // 2. Environmental Animations (NO extra green bamboo!)
    if (mapDef.theme !== "indoor" && mapDef.theme !== "cave") {
      this.add.particles(0, 0, "petal_dot", {
        x: { min: 0, max: worldW }, y: -10,
        speedX: { min: 14, max: 30 }, speedY: { min: 20, max: 42 },
        rotate: { min: 0, max: 360 }, scale: { start: 0.85, end: 0.4 },
        alpha: { start: 0.85, end: 0 }, lifespan: 6200, frequency: 380
      }).setDepth(925);
      for (const [bx, by] of [[320, 420], [980, 360], [680, 560]]) {
        const bf = this.add.text(bx, by, "🦋", { fontSize: "15px" }).setDepth(910);
        this.tweens.add({ targets: bf, x: bx + 95, y: by - 45, duration: 3400 + Math.random() * 1200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.tweens.add({ targets: bf, scaleX: 0.55, duration: 220, yoyo: true, repeat: -1 });
      }
      const wfX = mapDef.id === "duoshi_sect" ? 1270 : 1245;
      this.add.particles(wfX, 260, "waterfall_drop", {
        x: { min: -16, max: 16 }, speedY: { min: 70, max: 115 },
        alpha: { start: 0.65, end: 0 }, lifespan: 1100, frequency: 100
      }).setDepth(15);
    }
    if (mapDef.theme === "forest" || mapDef.theme === "cave" || isParallel) {
      this.add.particles(0, 0, "firefly_dot", {
        x: { min: 60, max: worldW - 60 }, y: { min: 80, max: worldH - 80 },
        speedX: { min: -16, max: 16 }, speedY: { min: -16, max: 16 },
        scale: { start: 0.85, end: 0.1 }, alpha: { start: 0.85, end: 0 },
        lifespan: 2800, frequency: 180
      }).setDepth(928);
    }
    if (mapDef.id === "bedsheet_sect") {
      for (const [rx, ry, delay] of [[1065, 225, 0], [1120, 200, 700], [1030, 255, 1300]]) {
        const rip = this.add.ellipse(rx, ry, 28, 12, 0xe8f7f2, 0).setStrokeStyle(1.8, 0xd8f3ea, 0.72).setDepth(5);
        this.tweens.add({ targets: rip, scaleX: 2.3, scaleY: 2.1, alpha: 0, duration: 2200, delay, repeat: -1 });
      }
    }

    const lanternPos = mapDef.id === "duoshi_sect"
      ? [[410, 320], [970, 320], [580, 580], [800, 580]]
      : mapDef.id === "bedsheet_sect"
        ? [[260, 200], [470, 200], [175, 420], [1135, 515]]
        : [[330, 260], [590, 210], [1080, 240]];
    for (const [lx, ly] of lanternPos) {
      const glow = this.add.image(lx, ly, "lantern_glow").setDepth(900).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
      this.tweens.add({ targets: glow, scale: 1.2, alpha: 0.38, duration: 1400 + Math.random() * 500, yoyo: true, repeat: -1 });
    }

    // Helper: click vs drag guard so dragging camera doesn't misfire clicks
    this._wasDragging = false;
    const bindDirectClick = (obj, item) => {
      obj.setInteractive({ useHandCursor: true });
      obj.on("pointerup", () => {
        if (this._wasDragging) return;
        this.executeInteractable(item);
      });
    };

    // 3. Clickable Buildings + Colliders
    this.obstacles = this.physics.add.staticGroup();
    this.interactables = [];

    for (const b of mapDef.buildings) {
      const bx = (b.x + b.w / 2) * 57;
      const by = (b.y + b.h / 2) * 48;
      const bw = b.w * 50;
      const bh = b.h * 40;
      const collider = this.add.rectangle(bx, by, bw, bh, 0x000000, 0);
      this.physics.add.existing(collider, true);
      this.obstacles.add(collider);

      const plaqueW = Math.max(114, b.label.length * 14);
      const plaqueBg = this.add.rectangle(bx, by + bh / 2 + 8, plaqueW, 28, 0xfaf6ee, 0.94)
        .setStrokeStyle(1.8, 0x8c6429, 0.98).setDepth(850);
      const plaqueTxt = this.add.text(bx, by + bh / 2 + 8, b.label, {
        fontFamily: "Noto Serif TC, serif", fontSize: "12px", fontStyle: "bold", color: "#1C3B2B"
      }).setOrigin(0.5).setDepth(851);

      const bItem = { type: "building", x: bx, y: by + bh / 2 + 28, prompt: `進入 ${b.label}`, data: b };
      if (b.action) {
        this.interactables.push(bItem);
        bindDirectClick(plaqueBg, bItem);
        bindDirectClick(plaqueTxt, bItem);
        plaqueBg.on("pointerover", () => plaqueBg.setFillStyle(0xf5e2b3, 1));
        plaqueBg.on("pointerout", () => plaqueBg.setFillStyle(0xfaf6ee, 0.94));
      } else {
        // Non-action main hall plaque opens Sect Story / Management
        const hallItem = { type: "building", x: bx, y: by + bh / 2 + 28, prompt: `查看 ${b.label}`, data: { ...b, action: "openSectStoryModal()" } };
        this.interactables.push(hallItem);
        bindDirectClick(plaqueBg, hallItem);
        bindDirectClick(plaqueTxt, hallItem);
        plaqueBg.on("pointerover", () => plaqueBg.setFillStyle(0xf5e2b3, 1));
        plaqueBg.on("pointerout", () => plaqueBg.setFillStyle(0xfaf6ee, 0.94));
      }
    }

    // 4. Hidden Inspectable Map Props (Clickable!)
    const secrets = mapDef.id === "duoshi_sect"
      ? [{ id: "sec_incense", x: 688, y: 295, icon: "🪔", label: "主殿香爐", msg: "上香祈福！靈氣微微湧動（+5 修為）", xp: 5 }]
      : mapDef.id === "bedsheet_sect"
        ? [{ id: "sec_pond", x: 1030, y: 315, icon: "🪷", label: "洞府蓮池", msg: "靜心觀蓮，感覺背單字更專注了（+5 修為）", xp: 5 }]
        : mapDef.id === "adventure_forest"
          ? [{ id: "sec_blanket", x: 260, y: 410, icon: "🛏️", label: "神秘備用被單", msg: "在竹林裡撿到王小胖藏的私房靈石！（+15 靈石）", stones: 15 }]
          : [];
    for (const sc of secrets) {
      const sIcon = this.add.text(sc.x, sc.y, sc.icon, { fontSize: "24px" }).setOrigin(0.5).setDepth(sc.y);
      this.tweens.add({ targets: sIcon, y: sc.y - 4, duration: 1300, yoyo: true, repeat: -1 });
      const sItem = { type: "secret", x: sc.x, y: sc.y, prompt: `調查 ${sc.label}`, data: sc };
      this.interactables.push(sItem);
      bindDirectClick(sIcon, sItem);
    }

    // 5. Clickable Portals (including 築基期 Parallel World rift!)
    for (const p of mapDef.portals) {
      const px = p.x * 57;
      const py = p.y * 48;
      const isLocked = p.reqRealm && (u.realmIndex || 0) < p.reqRealm;
      const ringColor = p.targetMap === "parallel_world" ? 0xa855f7 : 0xe8c670;
      const ring = this.add.circle(px, py, 26, ringColor, 0.28).setStrokeStyle(2.2, ringColor, 0.95).setDepth(12);
      this.tweens.add({ targets: ring, scale: 1.2, alpha: 0.55, duration: 900, yoyo: true, repeat: -1 });
      const pLbl = this.add.text(px, py - 34, isLocked ? `🔒 ${p.label}` : p.label, {
        fontFamily: "Noto Sans TC, sans-serif", fontSize: "12px", fontStyle: "bold", color: "#FAF6EE",
        backgroundColor: "rgba(19,40,29,0.88)", padding: { x: 8, y: 3 }
      }).setOrigin(0.5).setDepth(852);
      const pItem = { type: "portal", x: px, y: py, prompt: p.label, data: p };
      this.interactables.push(pItem);
      bindDirectClick(ring, pItem);
      bindDirectClick(pLbl, pItem);
    }

    // 6. Clickable Chests
    for (const c of mapDef.chests) {
      if ((rpg.openedChests || []).includes(c.id)) continue;
      const cx = c.x * 57;
      const cy = c.y * 48;
      const icon = this.add.text(cx, cy, c.herb ? "🌿" : "🎁", { fontSize: "30px" }).setOrigin(0.5).setDepth(cy);
      this.tweens.add({ targets: icon, y: cy - 6, duration: 1100, yoyo: true, repeat: -1 });
      const cLbl = this.add.text(cx, cy - 26, c.label, {
        fontFamily: "Noto Sans TC, sans-serif", fontSize: "11px", fontStyle: "bold", color: "#FAF6EE",
        backgroundColor: "rgba(19,40,29,0.84)", padding: { x: 6, y: 2 }
      }).setOrigin(0.5).setDepth(852);
      const cItem = { type: "chest", x: cx, y: cy, prompt: `開啟／採集 ${c.label}`, data: c, sprite: icon, labelSprite: cLbl };
      this.interactables.push(cItem);
      bindDirectClick(icon, cItem);
      bindDirectClick(cLbl, cItem);
    }

    // 7. Clickable NPCs (Cover Art on main maps, Chibi Sprite Sheet in Parallel World!)
    for (const n of mapDef.npcs) {
      const nx = n.x * 57;
      const ny = n.y * 48;
      this.add.ellipse(nx, ny + 4, 48, 13, 0x0d1a14, 0.34).setDepth(ny - 2);
      let sp;
      if (isParallel) {
        const nTex = "hp_npc_" + n.id;
        _registerHandPaintedSheet(this, nTex, "npc_" + n.id);
        _ensure4DirAnims(this, nTex);
        sp = this.add.sprite(nx, ny, nTex, 0).setDisplaySize(72, 72).setOrigin(0.5, 0.88).setDepth(ny);
        sp.play(`${nTex}_idle_down`);
      } else {
        sp = this.add.image(nx, ny, "art_npc_" + n.id).setDisplaySize(74, 74).setOrigin(0.5, 0.88).setDepth(ny);
        this.tweens.add({ targets: sp, scaleY: sp.scaleY * 1.03, y: ny - 2, duration: 1250, yoyo: true, repeat: -1 });
      }
      const nLbl = this.add.text(nx, ny - 68, n.name, {
        fontFamily: "Noto Serif TC, serif", fontSize: "11px", fontStyle: "bold", color: "#FAF6EE",
        backgroundColor: "rgba(19,40,29,0.86)", padding: { x: 6, y: 2 }
      }).setOrigin(0.5).setDepth(855);

      const hasQ = RPG_QUEST_DEFS.some(q => q.npc === n.id && (rpg.quests[q.id] === "available" || (rpg.quests[q.id] === "active" && getQuestProgress(q) >= q.target)));
      if (hasQ) {
        const qBadge = this.add.text(nx + 28, ny - 68, "!", {
          fontSize: "13px", fontStyle: "bold", color: "#13281D", backgroundColor: "#E8C670", padding: { x: 5, y: 1 }
        }).setOrigin(0.5).setDepth(856);
        this.tweens.add({ targets: qBadge, y: ny - 75, duration: 580, yoyo: true, repeat: -1 });
      }
      const nItem = { type: "npc", x: nx, y: ny, prompt: `與 ${n.name} 對話`, data: n };
      this.interactables.push(nItem);
      bindDirectClick(sp, nItem);
      bindDirectClick(nLbl, nItem);
    }

    // 8. Clickable Monsters
    for (const m of mapDef.monsters) {
      const mx = m.x * 57;
      const my = m.y * 48;
      this.add.ellipse(mx, my + 4, 52, 14, 0x0d1a14, 0.36).setDepth(my - 2);
      const msp = this.add.image(mx, my, "art_mon_" + m.id).setDisplaySize(78, 78).setOrigin(0.5, 0.88).setDepth(my);
      this.tweens.add({ targets: msp, x: mx + 28, duration: 1700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: msp, y: my - 5, duration: 760, yoyo: true, repeat: -1 });
      const mLbl = this.add.text(mx, my - 68, m.name, {
        fontFamily: "Noto Sans TC, sans-serif", fontSize: "11px", fontStyle: "bold", color: "#FAF6EE",
        backgroundColor: "rgba(107,82,110,0.9)", padding: { x: 6, y: 2 }
      }).setOrigin(0.5).setDepth(855);
      const mItem = { type: "monster", x: mx, y: my, prompt: `⚔️ 迎戰 ${m.name}`, data: m, sprite: msp };
      this.interactables.push(mItem);
      bindDirectClick(msp, mItem);
      bindDirectClick(mLbl, mItem);
    }

    // 9. Player Hero & Pet
    const startX = Math.max(80, Math.min(worldW - 80, (rpg.x || 600) * 1.43));
    const startY = Math.max(80, Math.min(worldH - 80, (rpg.y || 360) * 1.2));
    this.facing = "down";
    this.walkBob = 0;

    this.petShadow = this.add.ellipse(startX - 52, startY + 8, 34, 10, 0x0d1a14, 0.34);
    this.playerShadow = this.add.ellipse(startX, startY + 6, 52, 14, 0x0d1a14, 0.4);

    if (isParallel) {
      this.petSprite = this.add.sprite(startX - 52, startY + 6, this.petTex, 0).setDisplaySize(54, 54).setOrigin(0.5, 0.88);
      this.petSprite.play(`${this.petTex}_idle_down`);
      this.player = this.physics.add.sprite(startX, startY, this.heroTex, 0).setDisplaySize(74, 74).setOrigin(0.5, 0.88);
      this.player.play(`${this.heroTex}_idle_down`);
    } else {
      this.petSprite = this.add.image(startX - 52, startY + 6, "art_pet").setDisplaySize(54, 54).setOrigin(0.5, 0.88);
      this.player = this.physics.add.image(startX, startY, "art_hero").setDisplaySize(86, 86).setOrigin(0.5, 0.88);
    }
    this.player.setCollideWorldBounds(true);
    if (this.player.body) {
      this.player.body.setSize(this.player.width * 0.48, this.player.height * 0.35);
      this.player.body.setOffset(this.player.width * 0.26, this.player.height * 0.55);
    }
    this.physics.add.collider(this.player, this.obstacles);

    this.playerLabel = this.add.text(startX, startY - 76, state.user.daoTitle || "宗主", {
      fontFamily: "Noto Serif TC, serif", fontSize: "12px", fontStyle: "bold", color: "#E8C670",
      backgroundColor: "rgba(19,40,29,0.88)", padding: { x: 6, y: 2 }
    }).setOrigin(0.5).setDepth(860);

    // 10. Camera Follow + Mouse/Touch Drag Camera Panning!
    this.cameraFollowing = true;
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    this._dragStart = null;
    this.input.on("pointerdown", p => {
      this._dragStart = { x: p.x, y: p.y, sx: this.cameras.main.scrollX, sy: this.cameras.main.scrollY };
      this._wasDragging = false;
    });
    this.input.on("pointermove", p => {
      if (!p.isDown || !this._dragStart) return;
      const dx = p.x - this._dragStart.x;
      const dy = p.y - this._dragStart.y;
      if (Math.hypot(dx, dy) > 8) {
        this._wasDragging = true;
        if (this.cameraFollowing) {
          this.cameras.main.stopFollow();
          this.cameraFollowing = false;
        }
        this.cameras.main.scrollX = Phaser.Math.Clamp(this._dragStart.sx - dx, 0, worldW - this.cameras.main.width);
        this.cameras.main.scrollY = Phaser.Math.Clamp(this._dragStart.sy - dy, 0, worldH - this.cameras.main.height);
      }
    });
    this.input.on("pointerup", () => {
      this._dragStart = null;
      setTimeout(() => { this._wasDragging = false; }, 50);
    });

    // 11. Ambient Mist & Golden Qi Motes
    this.add.particles(0, 0, "mist_puff", {
      x: { min: -60, max: worldW + 60 }, y: { min: 40, max: worldH - 40 },
      speedX: { min: 8, max: 18 }, scale: { start: 1.5, end: 2.3 },
      alpha: { start: 0, end: 0.18, ease: "Sine.easeInOut" }, lifespan: 7500, frequency: 750
    }).setDepth(920);
    this.add.particles(0, 0, "qi_dot", {
      x: { min: 0, max: worldW }, y: { min: 0, max: worldH },
      speedY: { min: -18, max: -6 }, speedX: { min: -12, max: 16 },
      scale: { start: 0.7, end: 0 }, alpha: { start: 0.55, end: 0 }, lifespan: 3600, frequency: 180
    }).setDepth(930);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys("W,A,S,D,E,SPACE");
  }

  recenterCamera() {
    if (!this.player) return;
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);
    this.cameraFollowing = true;
  }

  update(time, delta) {
    if (!this.player || !this.player.body) return;
    if (document.querySelector("#modalOverlay:not(.hidden)")) {
      this.player.setVelocity(0);
      return;
    }

    // Combine global window._rpgKeys (works even without clicking canvas!) + Phaser keys + Touch D-Pad
    const gk = window._rpgKeys || {};
    let vx = window._rpgPadDir?.dx || 0;
    let vy = window._rpgPadDir?.dy || 0;
    if (gk["a"] || gk["arrowleft"] || this.cursors.left.isDown || this.wasd.A.isDown) vx -= 1;
    if (gk["d"] || gk["arrowright"] || this.cursors.right.isDown || this.wasd.D.isDown) vx += 1;
    if (gk["w"] || gk["arrowup"] || this.cursors.up.isDown || this.wasd.W.isDown) vy -= 1;
    if (gk["s"] || gk["arrowdown"] || this.cursors.down.isDown || this.wasd.S.isDown) vy += 1;

    const speed = 250;
    const isMoving = vx !== 0 || vy !== 0;
    if (isMoving) {
      if (!this.cameraFollowing) this.recenterCamera();
      const len = Math.hypot(vx, vy);
      vx = (vx / len) * speed;
      vy = (vy / len) * speed;
      this.player.setVelocity(vx, vy);
      if (Math.abs(vx) > Math.abs(vy)) this.facing = vx < 0 ? "left" : "right";
      else this.facing = vy < 0 ? "up" : "down";

      if (this.isParallel) {
        this.player.play(`${this.heroTex}_walk_${this.facing}`, true);
        this.petSprite.play(`${this.petTex}_walk_${this.facing}`, true);
      } else {
        if (vx < -10) this.player.setFlipX(true);
        else if (vx > 10) this.player.setFlipX(false);
        this.walkBob += delta * 0.016;
        this.player.angle = Math.sin(this.walkBob) * 5;
      }
    } else {
      this.player.setVelocity(0);
      if (this.isParallel) {
        this.player.play(`${this.heroTex}_idle_${this.facing}`, true);
        this.petSprite.play(`${this.petTex}_idle_${this.facing}`, true);
      } else {
        this.player.angle = 0;
      }
    }

    this.player.setDepth(this.player.y);
    this.playerShadow.setPosition(this.player.x, this.player.y + 4).setDepth(this.player.y - 2);
    this.petSprite.setDepth(this.petSprite.y);
    this.petShadow.setPosition(this.petSprite.x, this.petSprite.y + 4).setDepth(this.petSprite.y - 2);

    const offMap = { down: [0, -48], up: [0, 48], left: [54, 4], right: [-54, 4] };
    const [ox, oy] = offMap[this.facing] || [0, -48];
    this.petSprite.x += (this.player.x + ox - this.petSprite.x) * 0.09;
    this.petSprite.y += (this.player.y + oy - this.petSprite.y) * 0.09;
    if (!this.isParallel) this.petSprite.setFlipX(this.player.flipX);

    this.playerLabel.setPosition(this.player.x, this.player.y - 76);

    const rpg = ensureRpgState();
    rpg.x = Math.round(this.player.x / 1.43);
    rpg.y = Math.round(this.player.y / 1.2);

    this.nearest = this._getNearest();
    const promptEl = document.getElementById("rpgInteractPrompt");
    if (promptEl) {
      if (this.nearest) {
        promptEl.textContent = `[E / 空白鍵 / 點擊] ${this.nearest.prompt}`;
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
    let best = null, bestD = 98;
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
      showToast("請移動或直接點擊地圖上的建築牌匾、NPC、寶箱或傳送陣！");
      return;
    }
    this.executeInteractable(target);
  }

  executeInteractable(target) {
    const rpg = ensureRpgState();
    const u = state.user;
    if (target.type === "portal") {
      if (target.data.reqRealm && (u.realmIndex || 0) < target.data.reqRealm) {
        SoundEngine.click();
        const curR = REALMS[u.realmIndex || 0]?.name || "小廢材";
        showToast(`🔒 達到【築基期】後解鎖神秘彩蛋「平行時空」！目前境界：${curR}`, "plum");
        return;
      }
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
      if (target.labelSprite) target.labelSprite.destroy();
      this.interactables = this.interactables.filter(x => x !== target);
      saveState();
      const itemLabel = c.item && RPG_ITEMS[c.item] ? ` + ${RPG_ITEMS[c.item].icon} ${RPG_ITEMS[c.item].name}` : "";
      const herbLabel = c.herb ? ` + 🌿 靈草x${c.herb}` : "";
      showToast(`✨ 開啟 ${c.label}：靈石 +${c.stones}${herbLabel}${itemLabel}`, "gold");
    }
  }
}

// Independent Phaser 3 BattleScene (Uses Cover/Selection Painted Artwork!)
class XianxiaBattleScene extends _PhaserBaseScene {
  constructor() {
    super("BattleScene");
  }

  preload() {
    const u = state.user;
    const t = state.trial;
    const monster = MONSTERS.find(m => m.id === t.monsterId) || MONSTERS[0];
    const m = {
      bg_trial: ASSETS.trialBg,
      raw_hero: getBreed(u.charId, u.breedId).img,
      raw_pet: (PETS.find(p => p.id === u.petId) || PETS[0]).img,
      raw_boss: monster.img
    };
    for (const [k, src] of Object.entries(m)) {
      if (src && !this.textures.exists(k)) this.load.image(k, src);
    }
  }

  create() {
    window._phaserBattleScene = this;
    if (typeof SoundEngine !== "undefined" && SoundEngine.playBgm) SoundEngine.playBgm("battle");
    const u = state.user;
    const w = 820, h = 250;

    this.add.image(w / 2, h / 2, "bg_trial").setDisplaySize(w, h).setAlpha(0.88);
    this.add.rectangle(w / 2, h / 2, w, h, 0x131e18, 0.28);
    _createPropTextures(this);

    const isTransparentCatKing = u.charId === "cat" && (u.breedId || "orange") === "orange";
    _makeSoftCutoutTexture(this, "raw_hero", "b_hero", isTransparentCatKing);
    _makeSoftCutoutTexture(this, "raw_pet", "b_pet", false);
    _makeSoftCutoutTexture(this, "raw_boss", "b_boss", false);

    this.add.ellipse(215, 206, 86, 18, 0x000000, 0.42);
    this.add.ellipse(115, 202, 54, 14, 0x000000, 0.36);
    this.add.ellipse(615, 206, 94, 20, 0x000000, 0.42);

    this.petSp = this.add.image(115, 166, "b_pet").setDisplaySize(70, 70);
    this.heroSp = this.add.image(215, 148, "b_hero").setDisplaySize(116, 116);
    this.bossSp = this.add.image(615, 144, "b_boss").setDisplaySize(120, 120);

    this.tweens.add({ targets: this.heroSp, y: 142, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.tweens.add({ targets: this.petSp, y: 160, duration: 950, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.tweens.add({ targets: this.bossSp, y: 137, duration: 1250, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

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
    this.tweens.add({
      targets: atkActor, x: 500, duration: 210, ease: "Power2", yoyo: true,
      onYoyo: () => {
        const burst = this.add.particles(this.bossSp.x, this.bossSp.y, "qi_dot", {
          speed: { min: 90, max: 250 }, scale: { start: 1.3, end: 0 },
          tint: skillId === "pet" ? 0x70d6ff : skillId === "heal" ? 0xff9f43 : 0xe8c670,
          lifespan: 480, quantity: 20, emitting: false
        });
        burst.explode(20);
        this.bossSp.setTintFill(0xffffff);
        this.time.delayedCall(120, () => { if (this.bossSp) this.bossSp.clearTint(); });
        this.tweens.add({ targets: this.bossSp, x: 648, duration: 80, yoyo: true, repeat: 2 });
        this.cameras.main.shake(160, 0.012);
      },
      onComplete: () => { atkActor.x = origX; }
    });
  }

  playBossAttack() {
    if (!this.heroSp || !this.bossSp) return;
    this.tweens.add({
      targets: this.bossSp, x: 320, duration: 220, ease: "Power2", yoyo: true,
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
    this.tweens.add({ targets: this.bossSp, angle: 32, y: 200, alpha: 0.2, duration: 620, ease: "Power2" });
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
    width: 1280,
    height: 720,
    backgroundColor: "#13281D",
    scale: { mode: Phaser.Scale.ENVELOP, autoCenter: Phaser.Scale.CENTER_BOTH },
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
