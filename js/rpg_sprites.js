// =========================================================================
// HAND-PAINTED 2D ANIME-RPG SPRITE SHEET GENERATOR (Zero Pixel Art, Zero Square BG)
// Generates crisp anti-aliased 4-direction x 4-frame (128x128/frame -> 512x512)
// transparent-background sprite sheets with smooth Bezier lineart & soft shading:
// - Row 0: Down (Front)   | Row 1: Left (Side)
// - Row 2: Right (Side)   | Row 3: Up (Back)
// - Col 0: Idle A         | Col 1: Walk Left-Foot
// - Col 2: Idle B (Blink/Breath) | Col 3: Walk Right-Foot
// =========================================================================
const HP_SPRITE_CACHE = {};

const HP_BREED_PALETTES = {
  // 6 Cat Breeds (喵喵大王)
  orange:    { kind: "cat", fur: "#EB9244", shade: "#C96E24", earIn: "#FBC8B5", muzzle: "#FFF4E3", stripe: "#B85A18", eyes: "#3A2618" },
  tuxedo:    { kind: "cat", fur: "#2E3440", shade: "#1D2129", earIn: "#E8A0A8", muzzle: "#FAF6EE", stripe: "#1A1D24", eyes: "#D4A84A" },
  ragdoll:   { kind: "cat", fur: "#F7F2EA", shade: "#DDD2C3", earIn: "#8B6F60", muzzle: "#FFFFFF", stripe: "#8B6F60", eyes: "#4B86B4" },
  white:     { kind: "cat", fur: "#FDFBF7", shade: "#E6DFD3", earIn: "#F5B5BF", muzzle: "#FFFFFF", stripe: "#E6DFD3", eyes: "#5A8F7B" },
  black:     { kind: "cat", fur: "#252932", shade: "#15181F", earIn: "#756178", muzzle: "#353B47", stripe: "#14171D", eyes: "#E8C670" },
  siamese:   { kind: "cat", fur: "#F2E6D5", shade: "#D9C6AC", earIn: "#594338", muzzle: "#6B5245", stripe: "#594338", eyes: "#4E89AE" },
  // 6 Dog Breeds (熱血小汪)
  shiba:     { kind: "dog", fur: "#E39448", shade: "#C1722A", earIn: "#B86624", muzzle: "#FDF4E6", stripe: "#B86624", eyes: "#2B1E16" },
  husky:     { kind: "dog", fur: "#728191", shade: "#515E6B", earIn: "#E6B8B8", muzzle: "#FAF8F5", stripe: "#46515E", eyes: "#64A6BD" },
  chihuahua: { kind: "dog", fur: "#EBC89D", shade: "#C9A172", earIn: "#F4B8B8", muzzle: "#FFF8EE", stripe: "#C9A172", eyes: "#2B1E16" },
  maltese:   { kind: "dog", fur: "#FCF9F4", shade: "#E6DDD0", earIn: "#EDD4C4", muzzle: "#FFFFFF", stripe: "#E6DDD0", eyes: "#2B1E16" },
  golden:    { kind: "dog", fur: "#EAB458", shade: "#C78F32", earIn: "#C78F32", muzzle: "#FFF4DC", stripe: "#C78F32", eyes: "#2B1E16" },
  spitz:     { kind: "dog", fur: "#F9F6EE", shade: "#E5DBC9", earIn: "#EDD5BE", muzzle: "#FFFFFF", stripe: "#E5DBC9", eyes: "#2B1E16" }
};

function _strokeFill(ctx, fill, stroke = "#2B211A", lw = 3.2) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
}

function getHandPaintedSpriteSheet(key) {
  if (HP_SPRITE_CACHE[key]) return HP_SPRITE_CACHE[key];
  const F = 128;
  const c = document.createElement("canvas");
  c.width = F * 4;
  c.height = F * 4;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = true;

  for (let dir = 0; dir < 4; dir++) {
    for (let frame = 0; frame < 4; frame++) {
      ctx.save();
      ctx.translate(frame * F, dir * F);
      _drawHandPaintedFrame(ctx, key, dir, frame);
      ctx.restore();
    }
  }
  HP_SPRITE_CACHE[key] = c;
  return c;
}

function _drawHandPaintedFrame(ctx, key, dir, frame) {
  const isStepL = frame === 1;
  const isStepR = frame === 3;
  const isBlink = frame === 2;
  const bobY = (isStepL || isStepR) ? -4.5 : isBlink ? -1.5 : 0;

  // Soft ground contact shadow
  ctx.fillStyle = "rgba(18, 34, 24, 0.28)";
  ctx.beginPath();
  ctx.ellipse(64, 114, 28, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (key.startsWith("breed_")) {
    const pal = HP_BREED_PALETTES[key.slice(6)] || HP_BREED_PALETTES.orange;
    _drawHeroPainted(ctx, pal, dir, frame, bobY, isStepL, isStepR, isBlink);
  } else if (key.startsWith("npc_")) {
    _drawNpcPainted(ctx, key.slice(4), dir, frame, bobY, isStepL, isStepR, isBlink);
  } else if (key.startsWith("pet_")) {
    _drawPetPainted(ctx, key.slice(4), dir, frame, bobY, isStepL, isStepR, isBlink);
  } else if (key.startsWith("mon_")) {
    _drawMonsterPainted(ctx, key.slice(4), dir, frame, bobY, isStepL, isStepR, isBlink);
  }
}

function _drawHeroPainted(ctx, pal, dir, frame, bobY, isStepL, isStepR, isBlink) {
  const side = dir === 1 ? -1 : dir === 2 ? 1 : 0;
  const legL = isStepL ? -7 : isStepR ? 6 : 0;
  const legR = -legL;
  const tailSwing = isStepL ? -7 : isStepR ? 7 : 0;

  ctx.save();
  ctx.translate(0, bobY);

  // Tail behind body
  ctx.beginPath();
  if (side === 0) {
    ctx.moveTo(76, 86);
    ctx.quadraticCurveTo(98 + tailSwing, 76, 94 + tailSwing, 58);
    ctx.quadraticCurveTo(84 + tailSwing, 62, 74, 80);
  } else {
    const tx = side === 1 ? 42 : 86;
    ctx.moveTo(tx, 86);
    ctx.quadraticCurveTo(tx - side * 24, 74 + tailSwing * 0.5, tx - side * 18, 56 + tailSwing * 0.5);
    ctx.quadraticCurveTo(tx - side * 10, 62, tx, 80);
  }
  _strokeFill(ctx, pal.fur);

  // Feet / Paws (animated footsteps)
  ctx.beginPath();
  ctx.ellipse(50 + (side ? legL * 0.7 : 0), 104 + (side ? 0 : legL * 0.45), 9, 7, 0, 0, Math.PI * 2);
  _strokeFill(ctx, pal.muzzle);
  ctx.beginPath();
  ctx.ellipse(78 + (side ? legR * 0.7 : 0), 104 + (side ? 0 : legR * 0.45), 9, 7, 0, 0, Math.PI * 2);
  _strokeFill(ctx, pal.muzzle);

  // Cat wears Royal Crimson & Gold Cape (matching official artwork), Dog wears Bamboo-Green Robe
  ctx.beginPath();
  ctx.moveTo(39, 65);
  ctx.quadraticCurveTo(32, 96, 39, 103);
  ctx.quadraticCurveTo(64, 108, 89, 103);
  ctx.quadraticCurveTo(96, 96, 89, 65);
  ctx.closePath();
  const robeGrad = ctx.createLinearGradient(40, 66, 88, 104);
  if (pal.kind === "cat") {
    robeGrad.addColorStop(0, "#4F7D5A");
    robeGrad.addColorStop(1, "#2A5038");
  } else {
    robeGrad.addColorStop(0, "#4F7D5A");
    robeGrad.addColorStop(1, "#2A5038");
  }
  _strokeFill(ctx, robeGrad);
  if (pal.kind === "cat") {
    // White fluffy royal collar + gold paw clasp
    ctx.beginPath(); ctx.ellipse(64, 68, 22, 7, 0, 0, Math.PI * 2); _strokeFill(ctx, "#FAF6EE", "#2B211A", 2);
    ctx.beginPath(); ctx.arc(64, 71, 6, 0, Math.PI * 2); _strokeFill(ctx, "#E8C670", "#7A5518", 2);
  }

  // Inner cream robe lapel (when not facing up)
  if (dir !== 3) {
    ctx.beginPath();
    ctx.moveTo(56 + side * 4, 68);
    ctx.lineTo(64 + side * 6, 96);
    ctx.lineTo(72 + side * 4, 68);
    ctx.closePath();
    _strokeFill(ctx, "#FAF4E6", "#2B211A", 2.2);
  }

  // Antique gold waist sash
  ctx.beginPath();
  ctx.roundRect(41, 82, 46, 8, 4);
  _strokeFill(ctx, "#D4A84A", "#2B211A", 2.4);

  // Arms / Sleeves
  const armSwing = isStepL ? 5 : isStepR ? -5 : 0;
  ctx.beginPath();
  ctx.ellipse(38, 79 + armSwing * 0.6, 8, 11, 0.25, 0, Math.PI * 2);
  _strokeFill(ctx, "#4F7D5A");
  ctx.beginPath();
  ctx.ellipse(90, 79 - armSwing * 0.6, 8, 11, -0.25, 0, Math.PI * 2);
  _strokeFill(ctx, "#4F7D5A");

  // Dog carries glowing green Bamboo Sword
  if (pal.kind === "dog") {
    const sx = side === -1 ? 30 : 94;
    ctx.save();
    ctx.translate(sx, 74 - armSwing * 0.6);
    ctx.rotate(side === -1 ? -0.35 : 0.35);
    ctx.beginPath();
    ctx.roundRect(-4, -34, 8, 36, 3);
    _strokeFill(ctx, "#78C272", "#1C3B2B", 2.4);
    ctx.beginPath();
    ctx.roundRect(-8, -2, 16, 5, 2);
    _strokeFill(ctx, "#E2BE6B", "#2B211A", 2.2);
    ctx.restore();
  }

  // Head (large cute chibi proportions)
  const hx = 64 + side * 3;
  const hy = 46;

  // Ears
  ctx.beginPath();
  ctx.moveTo(hx - 24, hy - 14);
  ctx.lineTo(hx - 28, hy - 34);
  ctx.lineTo(hx - 8, hy - 22);
  ctx.closePath();
  _strokeFill(ctx, pal.fur);
  ctx.beginPath();
  ctx.moveTo(hx - 21, hy - 16);
  ctx.lineTo(hx - 24, hy - 28);
  ctx.lineTo(hx - 12, hy - 21);
  ctx.closePath();
  ctx.fillStyle = pal.earIn; ctx.fill();

  ctx.beginPath();
  ctx.moveTo(hx + 24, hy - 14);
  ctx.lineTo(hx + 28, hy - 34);
  ctx.lineTo(hx + 8, hy - 22);
  ctx.closePath();
  _strokeFill(ctx, pal.fur);
  ctx.beginPath();
  ctx.moveTo(hx + 21, hy - 16);
  ctx.lineTo(hx + 24, hy - 28);
  ctx.lineTo(hx + 12, hy - 21);
  ctx.closePath();
  ctx.fillStyle = pal.earIn; ctx.fill();

  // Main head ellipse
  ctx.beginPath();
  ctx.ellipse(hx, hy, 29, 25, 0, 0, Math.PI * 2);
  const headGrad = ctx.createRadialGradient(hx - 6, hy - 8, 4, hx, hy, 32);
  headGrad.addColorStop(0, pal.fur);
  headGrad.addColorStop(1, pal.shade);
  _strokeFill(ctx, headGrad);

  // Face (front & side)
  if (dir !== 3) {
    const fx = hx + side * 7;
    // Soft muzzle
    ctx.beginPath();
    ctx.ellipse(fx, hy + 9, 15, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.muzzle; ctx.fill();

    // Rosy cheeks
    ctx.fillStyle = "rgba(235, 130, 140, 0.35)";
    ctx.beginPath(); ctx.ellipse(fx - 15, hy + 7, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fx + 15, hy + 7, 5, 3, 0, 0, Math.PI * 2); ctx.fill();

    // Expressive eyes (Cat: cool half-lidded confident; Dog: bright enthusiastic)
    const eyeY = hy + 1;
    if (isBlink) {
      ctx.strokeStyle = "#2B211A"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(fx - 13, eyeY); ctx.quadraticCurveTo(fx - 9, eyeY + 3, fx - 5, eyeY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx + 5, eyeY); ctx.quadraticCurveTo(fx + 9, eyeY + 3, fx + 13, eyeY); ctx.stroke();
    } else {
      for (const ex of [fx - 10, fx + 10]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 4.5, pal.kind === "cat" ? 4.2 : 5, 0, 0, Math.PI * 2);
        ctx.fillStyle = pal.eyes; ctx.fill();
        // Eye highlight
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.arc(ex - 1.5, eyeY - 1.5, 1.7, 0, Math.PI * 2); ctx.fill();
        // Cool cat brow
        if (pal.kind === "cat") {
          ctx.strokeStyle = "#2B211A"; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(ex - 5, eyeY - 3.5); ctx.lineTo(ex + 5, eyeY - 2.5); ctx.stroke();
        }
      }
    }
    // Cute nose & mouth
    ctx.fillStyle = "#B85A6A";
    ctx.beginPath(); ctx.ellipse(fx, hy + 7, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2B211A"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx - 4, hy + 11); ctx.quadraticCurveTo(fx, hy + 13, fx + 4, hy + 11);
    ctx.stroke();
  }

  // Unified Headgear: Cat = Golden Crown, Dog = Xianxia Headband
  if (pal.kind === "cat") {
    ctx.beginPath();
    ctx.moveTo(hx - 12, hy - 20);
    ctx.lineTo(hx - 14, hy - 34);
    ctx.lineTo(hx - 5, hy - 26);
    ctx.lineTo(hx, hy - 37);
    ctx.lineTo(hx + 5, hy - 26);
    ctx.lineTo(hx + 14, hy - 34);
    ctx.lineTo(hx + 12, hy - 20);
    ctx.closePath();
    _strokeFill(ctx, "#F0CE75", "#7A5518", 2.4);
  } else {
    ctx.beginPath();
    ctx.roundRect(hx - 26, hy - 18, 52, 8, 4);
    _strokeFill(ctx, "#1C3B2B", "#2B211A", 2.2);
    ctx.beginPath();
    ctx.arc(hx + side * 4, hy - 14, 4.5, 0, Math.PI * 2);
    _strokeFill(ctx, "#E8C670", "#7A5518", 1.8);
  }

  ctx.restore();
}

function _drawNpcPainted(ctx, id, dir, frame, bobY, isStepL, isStepR, isBlink) {
  const styles = {
    duoshi_master: { robe: "#2E6A4E", robe2: "#1C4532", trim: "#E8C670", hair: "#F5F2EC", skin: "#FCE1CC", beard: true, style: "bun" },
    lin_aotian:    { robe: "#243759", robe2: "#16233A", trim: "#DFB24E", hair: "#1F2430", skin: "#FDE4D0", beard: false, style: "spiky" },
    su_qinghan:    { robe: "#CFE6DE", robe2: "#9CC2B5", trim: "#6B9B8A", hair: "#2C303D", skin: "#FFF2E8", beard: false, style: "pin" },
    wang_xiaopang: { robe: "#5A8D63", robe2: "#3E6B47", trim: "#D4A84A", hair: "#3D2E26", skin: "#FCDAC2", beard: false, style: "bun", chubby: true },
    su_xiaoyao:    { robe: "#64A068", robe2: "#427347", trim: "#E8C670", hair: "#3A2B24", skin: "#FDE3D0", beard: false, style: "twinbuns" },
    baibao_daoist: { robe: "#748A58", robe2: "#50633A", trim: "#C6993A", hair: "#3C322C", skin: "#FAD7BC", beard: false, style: "glasses" }
  };
  const st = styles[id] || styles.duoshi_master;
  ctx.save();
  ctx.translate(0, bobY);

  // Backpack for baibao_daoist
  if (id === "baibao_daoist") {
    ctx.beginPath(); ctx.roundRect(22, 46, 26, 48, 8);
    _strokeFill(ctx, "#9E6E38");
  }

  // Boots
  ctx.beginPath(); ctx.ellipse(52, 105, 8, 6, 0, 0, Math.PI * 2); _strokeFill(ctx, "#3A2C22");
  ctx.beginPath(); ctx.ellipse(76, 105, 8, 6, 0, 0, Math.PI * 2); _strokeFill(ctx, "#3A2C22");

  // Flowing Xianxia Robe
  const rw = st.chubby ? 30 : 23;
  ctx.beginPath();
  ctx.moveTo(64 - rw + 4, 66);
  ctx.quadraticCurveTo(64 - rw - 4, 98, 64 - rw, 104);
  ctx.lineTo(64 + rw, 104);
  ctx.quadraticCurveTo(64 + rw + 4, 98, 64 + rw - 4, 66);
  ctx.closePath();
  const rg = ctx.createLinearGradient(40, 66, 88, 104);
  rg.addColorStop(0, st.robe); rg.addColorStop(1, st.robe2);
  _strokeFill(ctx, rg);

  // Sash
  ctx.beginPath(); ctx.roundRect(64 - rw + 2, 82, (rw - 2) * 2, 7, 3);
  _strokeFill(ctx, st.trim, "#2B211A", 2.2);

  // Head
  ctx.beginPath(); ctx.ellipse(64, 46, 24, 22, 0, 0, Math.PI * 2);
  _strokeFill(ctx, st.skin);

  // Hair cap
  ctx.beginPath();
  ctx.arc(64, 42, 25, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(80, 34, 64, 32);
  ctx.quadraticCurveTo(48, 34, 39, 42);
  _strokeFill(ctx, st.hair);

  if (st.style === "bun") {
    ctx.beginPath(); ctx.arc(64, 18, 9, 0, Math.PI * 2); _strokeFill(ctx, st.hair);
    ctx.beginPath(); ctx.moveTo(50, 18); ctx.lineTo(78, 18); _strokeFill(ctx, null, "#E8C670", 3);
  } else if (st.style === "twinbuns") {
    ctx.beginPath(); ctx.arc(42, 24, 8, 0, Math.PI * 2); _strokeFill(ctx, st.hair);
    ctx.beginPath(); ctx.arc(86, 24, 8, 0, Math.PI * 2); _strokeFill(ctx, st.hair);
  } else if (st.style === "pin") {
    ctx.beginPath(); ctx.arc(64, 19, 8, 0, Math.PI * 2); _strokeFill(ctx, st.hair);
    ctx.beginPath(); ctx.moveTo(46, 17); ctx.lineTo(82, 17); _strokeFill(ctx, null, "#A8D5E5", 3.5);
  }

  // Face
  if (dir !== 3) {
    if (isBlink) {
      ctx.strokeStyle = "#2B211A"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(51, 48); ctx.lineTo(58, 48); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(70, 48); ctx.lineTo(77, 48); ctx.stroke();
    } else {
      for (const ex of [55, 73]) {
        ctx.beginPath(); ctx.arc(ex, 48, 3.8, 0, Math.PI * 2); ctx.fillStyle = "#2B211A"; ctx.fill();
        ctx.beginPath(); ctx.arc(ex - 1.2, 46.8, 1.4, 0, Math.PI * 2); ctx.fillStyle = "#FFFFFF"; ctx.fill();
      }
    }
    if (st.style === "glasses") {
      ctx.strokeStyle = "#5A4432"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(55, 48, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(73, 48, 7, 0, Math.PI * 2); ctx.stroke();
    }
    if (st.beard) {
      ctx.beginPath();
      ctx.moveTo(50, 56); ctx.quadraticCurveTo(64, 84, 78, 56); ctx.closePath();
      _strokeFill(ctx, "#FAF8F5", "#BDB6AA", 2);
    } else {
      ctx.strokeStyle = "#8C4A4A"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(64, 54, 4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    }
  }
  ctx.restore();
}

function _drawPetPainted(ctx, id, dir, frame, bobY, isStepL, isStepR, isBlink) {
  const side = dir === 1 ? -1 : dir === 2 ? 1 : 0;
  ctx.save();
  ctx.translate(0, bobY);
  if (id === "turtle") {
    ctx.beginPath(); ctx.ellipse(64, 78, 28, 20, 0, 0, Math.PI * 2); _strokeFill(ctx, "#4F7D5A");
    ctx.beginPath(); ctx.ellipse(64, 76, 18, 12, 0, 0, Math.PI * 2); _strokeFill(ctx, "#72A87E", "#C6993A", 2.4);
    const hx = 64 + side * 26;
    ctx.beginPath(); ctx.arc(hx, 68, 13, 0, Math.PI * 2); _strokeFill(ctx, "#8EC493");
    if (dir !== 3) {
      ctx.fillStyle = "#1E2420";
      ctx.beginPath(); ctx.arc(hx + side * 4 - 3, 66, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hx + side * 4 + 4, 66, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (id === "alpaca") {
    ctx.beginPath(); ctx.ellipse(64, 84, 22, 16, 0, 0, Math.PI * 2); _strokeFill(ctx, "#FAF5EB");
    ctx.beginPath(); ctx.ellipse(64 + side * 4, 52, 17, 20, 0, 0, Math.PI * 2); _strokeFill(ctx, "#FFFDF7");
    ctx.beginPath(); ctx.ellipse(54 + side * 4, 30, 5, 12, -0.2, 0, Math.PI * 2); _strokeFill(ctx, "#EFE2CF");
    ctx.beginPath(); ctx.ellipse(74 + side * 4, 30, 5, 12, 0.2, 0, Math.PI * 2); _strokeFill(ctx, "#EFE2CF");
    if (dir !== 3) {
      ctx.fillStyle = "#2B211A";
      ctx.beginPath(); ctx.arc(58 + side * 6, 50, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(70 + side * 6, 50, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#F0A8B0";
      ctx.beginPath(); ctx.ellipse(64 + side * 6, 57, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.beginPath(); ctx.ellipse(64, 80, 22, 22, 0, 0, Math.PI * 2); _strokeFill(ctx, "#D49257");
    ctx.beginPath(); ctx.ellipse(64, 82, 13, 14, 0, 0, Math.PI * 2); ctx.fillStyle = "#F7E2C8"; ctx.fill();
    ctx.beginPath(); ctx.arc(64 + side * 3, 48, 18, 0, Math.PI * 2); _strokeFill(ctx, "#DF9E63");
    ctx.beginPath(); ctx.ellipse(52, 26, 5, 13, -0.2, 0, Math.PI * 2); _strokeFill(ctx, "#D49257");
    ctx.beginPath(); ctx.ellipse(76, 26, 5, 13, 0.2, 0, Math.PI * 2); _strokeFill(ctx, "#D49257");
    ctx.beginPath(); ctx.arc(40, 78, 9, 0, Math.PI * 2); _strokeFill(ctx, "#B83B3B");
    ctx.beginPath(); ctx.arc(88, 78, 9, 0, Math.PI * 2); _strokeFill(ctx, "#B83B3B");
    if (dir !== 3) {
      ctx.fillStyle = "#2B211A";
      ctx.beginPath(); ctx.arc(57 + side * 4, 46, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(71 + side * 4, 46, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function _drawMonsterPainted(ctx, id, dir, frame, bobY, isStepL, isStepR) {
  const wig = isStepL ? -6 : isStepR ? 6 : 0;
  ctx.save();
  ctx.translate(0, bobY);
  if (id === "spider" || id === "queen") {
    const col = id === "queen" ? "#633866" : "#786350";
    ctx.strokeStyle = "#2B211A"; ctx.lineWidth = 4.5;
    for (let i = 0; i < 3; i++) {
      const ly = 64 + i * 13;
      ctx.beginPath(); ctx.moveTo(40, ly); ctx.quadraticCurveTo(22, ly - 8 + wig * (i % 2 ? 1 : -1), 16, ly + 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(88, ly); ctx.quadraticCurveTo(106, ly - 8 - wig * (i % 2 ? 1 : -1), 112, ly + 12); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(64, 72, 28, 24, 0, 0, Math.PI * 2); _strokeFill(ctx, col);
    if (id === "queen") {
      ctx.beginPath(); ctx.moveTo(50, 50); ctx.lineTo(54, 34); ctx.lineTo(64, 44); ctx.lineTo(74, 34); ctx.lineTo(78, 50); ctx.closePath();
      _strokeFill(ctx, "#E8C670");
    }
    for (const [ex, ey, er] of [[54, 68, 5], [74, 68, 5], [64, 62, 4.2], [58, 76, 3.2], [70, 76, 3.2]]) {
      ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); _strokeFill(ctx, "#FAF6EE", "#2B211A", 1.8);
      ctx.beginPath(); ctx.arc(ex, ey, er * 0.48, 0, Math.PI * 2); ctx.fillStyle = "#1E1A22"; ctx.fill();
    }
  } else if (id === "roach") {
    ctx.beginPath(); ctx.ellipse(36, 56 + wig, 20, 11, -0.4, 0, Math.PI * 2); _strokeFill(ctx, "rgba(250,246,238,0.85)");
    ctx.beginPath(); ctx.ellipse(92, 56 - wig, 20, 11, 0.4, 0, Math.PI * 2); _strokeFill(ctx, "rgba(250,246,238,0.85)");
    ctx.beginPath(); ctx.ellipse(64, 74, 22, 26, 0, 0, Math.PI * 2); _strokeFill(ctx, "#7A4C2E");
    ctx.beginPath(); ctx.arc(56, 62, 4.5, 0, Math.PI * 2); _strokeFill(ctx, "#FAF6EE", "#2B211A", 1.8);
    ctx.beginPath(); ctx.arc(72, 62, 4.5, 0, Math.PI * 2); _strokeFill(ctx, "#FAF6EE", "#2B211A", 1.8);
    ctx.fillStyle = "#1E1A22"; ctx.beginPath(); ctx.arc(56, 62, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(72, 62, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.ellipse(34, 54 + wig, 22, 10, -0.35, 0, Math.PI * 2); _strokeFill(ctx, "rgba(218,240,245,0.82)");
    ctx.beginPath(); ctx.ellipse(94, 54 - wig, 22, 10, 0.35, 0, Math.PI * 2); _strokeFill(ctx, "rgba(218,240,245,0.82)");
    ctx.beginPath(); ctx.ellipse(64, 70, 18, 22, 0, 0, Math.PI * 2); _strokeFill(ctx, "#523F66");
    ctx.beginPath(); ctx.moveTo(61, 88); ctx.lineTo(64, 108); ctx.lineTo(67, 88); ctx.closePath(); _strokeFill(ctx, "#6FB868");
    ctx.beginPath(); ctx.arc(57, 64, 4.5, 0, Math.PI * 2); _strokeFill(ctx, "#FAF6EE", "#2B211A", 1.8);
    ctx.beginPath(); ctx.arc(71, 64, 4.5, 0, Math.PI * 2); _strokeFill(ctx, "#FAF6EE", "#2B211A", 1.8);
    ctx.fillStyle = "#1E1A22"; ctx.beginPath(); ctx.arc(57, 64, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(71, 64, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Legacy canvas helper (for offline fallback)
function drawRpgSprite(ctx, key, dir, frame, x, y, size, opts = {}) {
  const sheet = getHandPaintedSpriteSheet(key);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (opts.hitFlash) ctx.filter = "brightness(2.2)";
  else if (opts.defeated) ctx.globalAlpha = 0.45;
  ctx.drawImage(sheet, (frame % 4) * 128, (dir % 4) * 128, 128, 128, Math.round(x), Math.round(y), size, size);
  ctx.restore();
}
