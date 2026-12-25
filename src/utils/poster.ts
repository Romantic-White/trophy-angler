import {
  APP_VERSION,
  AUTHOR_SIGNATURE,
  FISH_GRADES,
  FISH_MAP,
  FISHING_STYLE_META,
  GRADE_ORDER,
  PITY_MAX,
  RARITIES,
  ROD_MAP,
  SEA_MAP,
  getStarScoreTier
} from '../data/gameData';
import { CatchRecord, LiveGradeRates, SaveState } from '../types';
import { drawFishSpriteOnCanvas, loadFishSpriteAsync } from './fishArt';
import { computeGearPower } from './storage';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function generateTrophyPosterDataUrl(record: CatchRecord): Promise<string> {
  const species = FISH_MAP[record.fishId];
  const sea = SEA_MAP[record.seaId];
  const rarity = RARITIES[record.rarity];
  const gradeMeta = FISH_GRADES[record.grade || 'R'];

  const [bgImg] = await Promise.all([
    loadImage(sea.bgAsset),
    loadFishSpriteAsync(record.fishId)
  ]);

  const W = 1200;
  const H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, '#070a12');
  baseGrad.addColorStop(0.5, '#0e1422');
  baseGrad.addColorStop(1, '#090b10');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  if (bgImg) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.drawImage(bgImg, 0, 0, W, H);
    ctx.restore();
    const vignette = ctx.createRadialGradient(W * 0.36, H * 0.48, 80, W * 0.5, H * 0.5, W * 0.72);
    vignette.addColorStop(0, 'rgba(8, 12, 22, 0.22)');
    vignette.addColorStop(0.65, 'rgba(7, 10, 18, 0.86)');
    vignette.addColorStop(1, 'rgba(5, 7, 13, 0.97)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 220, 140, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();

  const halo = ctx.createRadialGradient(365, 360, 20, 365, 360, 285);
  halo.addColorStop(0, rarity.glow);
  halo.addColorStop(0.52, 'rgba(255, 205, 92, 0.14)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(40, 60, 650, 600);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 20, 20, W - 40, H - 40, 18);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, 32, 32, W - 64, H - 64, 12);
  ctx.stroke();

  const corners = [
    [20, 20, 1, 1],
    [W - 20, 20, -1, 1],
    [20, H - 20, 1, -1],
    [W - 20, H - 20, -1, -1]
  ];
  ctx.fillStyle = '#f5d26b';
  for (const [cx, cy, dx, dy] of corners) {
    ctx.fillRect(cx + (dx < 0 ? -36 : 0), cy + (dy < 0 ? -6 : 0), 36, 6);
    ctx.fillRect(cx + (dx < 0 ? -6 : 0), cy + (dy < 0 ? -36 : 0), 6, 36);
  }

  ctx.fillStyle = '#f5d26b';
  ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillText('TROPHY ANGLER · 神竿钓王官方巨物鉴证', 58, 76);

  ctx.fillStyle = 'rgba(245, 210, 107, 0.78)';
  ctx.font = 'bold 16px "Consolas", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`CERT #${record.uid.slice(-8).toUpperCase()}  ·  ${APP_VERSION}`, W - 58, 76);
  ctx.textAlign = 'left';

  ctx.save();
  roundRectPath(ctx, 56, 108, 610, 492, 16);
  ctx.fillStyle = 'rgba(8, 12, 22, 0.68)';
  ctx.fill();
  ctx.strokeStyle = gradeMeta.color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, 56, 108, 610, 492, 16);
  ctx.clip();
  ctx.translate(361, 354);
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 220, 120, 0.04)' : 'rgba(255,255,255,0.015)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-26, -340);
    ctx.lineTo(26, -340);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  drawFishSpriteOnCanvas(ctx, record.fishId, 361, 344, 520, 380, {
    isShiny: record.isShiny,
    glowColor: gradeMeta.color
  });

  // Grade + Rarity + Shiny badges
  const badgeX = 76;
  const badgeY = 128;
  roundRectPath(ctx, badgeX, badgeY, 92, 38, 8);
  ctx.fillStyle = 'rgba(12, 16, 28, 0.92)';
  ctx.fill();
  ctx.strokeStyle = gradeMeta.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = gradeMeta.color;
  ctx.font = 'bold 20px "Consolas", sans-serif';
  ctx.fillText(gradeMeta.label, badgeX + 26, badgeY + 26);

  roundRectPath(ctx, badgeX + 104, badgeY, 134, 38, 8);
  ctx.fillStyle = 'rgba(12, 16, 28, 0.88)';
  ctx.fill();
  ctx.strokeStyle = rarity.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = rarity.color;
  ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
  ctx.fillText(`★ ${rarity.name}`, badgeX + 120, badgeY + 25);

  if (record.isShiny) {
    roundRectPath(ctx, badgeX + 250, badgeY, 150, 38, 8);
    ctx.fillStyle = 'rgba(42, 24, 66, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#7ef9ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff39e';
    ctx.font = 'bold 17px "Microsoft YaHei", sans-serif';
    ctx.fillText('✨ 稀世异色', badgeX + 270, badgeY + 25);
  }

  // Ruler scale
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, 560);
  ctx.lineTo(626, 560);
  ctx.stroke();
  for (let i = 0; i <= 20; i++) {
    const rx = 96 + (530 * i) / 20;
    const h = i % 5 === 0 ? 12 : 6;
    ctx.beginPath();
    ctx.moveTo(rx, 560 - h);
    ctx.lineTo(rx, 560);
    ctx.stroke();
  }
  ctx.fillStyle = '#d9c58e';
  ctx.font = '14px "Consolas", monospace';
  ctx.fillText(`体长标尺 · ${record.lengthCm.toFixed(1)} cm`, 96, 584);

  const colX = 702;

  ctx.fillStyle = rarity.color;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('★'.repeat(rarity.stars), colX, 146);

  ctx.fillStyle = '#fffaf0';
  ctx.font = 'bold 46px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillText(species.name, colX, 206);

  ctx.fillStyle = 'rgba(220, 210, 185, 0.72)';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(species.enName, colX, 238);

  const isGoldCrown = record.crown === 'SSS' || record.crown === 'S+' || record.crown === 'S';
  roundRectPath(ctx, colX, 260, 442, 66, 12);
  ctx.fillStyle = isGoldCrown ? 'rgba(212, 175, 55, 0.16)' : 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = isGoldCrown ? '#ffd24d' : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = isGoldCrown ? '#ffd866' : '#dce6f5';
  ctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
  const crownLabel =
    record.crown === 'SSS'
      ? '👑 SSS 金冠巨无霸'
      : record.crown === 'S+'
        ? '👑 S+ 超重金冠'
        : record.crown === 'S'
          ? '👑 S 级银冠巨物'
          : `🏅 ${record.crown} 级认证体型`;
  ctx.fillText(crownLabel, colX + 20, 302);

  const metrics = [
    { label: '实测体重', value: `${record.weightKg.toFixed(1)} kg`, accent: '#ffd866' },
    { label: '实测体长', value: `${record.lengthCm.toFixed(1)} cm`, accent: '#7ef9ff' },
    { label: '综合掉率', value: `${record.dropRatePct.toFixed(2)}%`, accent: rarity.color },
    { label: '鉴证估值', value: `${record.valueCoins.toLocaleString()} 渔币`, accent: '#58f29c' }
  ];

  metrics.forEach((m, idx) => {
    const mx = colX + (idx % 2) * 228;
    const my = 348 + Math.floor(idx / 2) * 102;
    roundRectPath(ctx, mx, my, 214, 88, 12);
    ctx.fillStyle = 'rgba(13, 18, 30, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#9aa8c4';
    ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillText(m.label, mx + 18, my + 30);

    ctx.fillStyle = m.accent;
    ctx.font = 'bold 28px "Consolas", "Microsoft YaHei", sans-serif';
    ctx.fillText(m.value, mx + 18, my + 67);
  });

  const dt = new Date(record.caughtAt);
  const dateStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(
    2,
    '0'
  )}`;

  roundRectPath(ctx, colX, 556, 442, 46, 10);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.fill();
  ctx.fillStyle = '#d7deed';
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  ctx.fillText(
    `钓场：${sea.name}   ·   钓法：${FISHING_STYLE_META[record.style].name}`,
    colX + 18,
    585
  );

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
  ctx.beginPath();
  ctx.moveTo(56, 636);
  ctx.lineTo(W - 56, 636);
  ctx.stroke();

  ctx.fillStyle = '#a8b3c9';
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  ctx.fillText(`捕捞时间：${dateStr}`, 58, 668);

  ctx.fillStyle = '#f5d26b';
  ctx.font = 'bold 20px Georgia, "Microsoft YaHei", serif';
  ctx.textAlign = 'right';
  ctx.fillText(`神竿钓王 Trophy Angler ${APP_VERSION} · ${AUTHOR_SIGNATURE}`, W - 58, 668);

  return canvas.toDataURL('image/png');
}

/**
 * Generates a tall luxury dark-gold pixel "本轮爆护长战报 PNG" for sharing in groups.
 */
export async function generateLivewellReportDataUrl(
  state: SaveState,
  rates: LiveGradeRates
): Promise<string> {
  const lw = state.livewell;
  const sea = SEA_MAP[state.currentSea];
  const rod = ROD_MAP[state.gear.equippedRod];
  const stacks = Object.values(lw.stacks).sort((a, b) => {
    const gDiff = GRADE_ORDER.indexOf(b.grade) - GRADE_ORDER.indexOf(a.grade);
    if (gDiff !== 0) return gDiff;
    return b.totalValue - a.totalValue;
  });

  const starFishes = [...lw.starFishes].sort((a, b) => b.score - a.score);

  // Preload all sprites used in report
  const fishIds = Array.from(
    new Set([...stacks.map((s) => s.fishId), ...starFishes.map((s) => s.baseFishId)])
  );
  await Promise.all([loadImage(sea.bgAsset), ...fishIds.map((id) => loadFishSpriteAsync(id))]);

  const W = 1080;
  const cols = 4;
  const cardW = 230;
  const cardH = 166;
  const gap = 16;
  const startX = 56;

  const stackRows = Math.max(1, Math.ceil(stacks.length / cols));
  const starRows = starFishes.length > 0 ? Math.ceil(starFishes.length / 3) : 0;

  const headerH = 310;
  const stacksH = 56 + stackRows * (cardH + gap);
  const starSectionH = starRows > 0 ? 72 + starRows * 138 : 0;
  const footerH = 100;
  const H = Math.max(760, headerH + stacksH + starSectionH + footerH);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Luxury dark obsidian-gold backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#090d18');
  grad.addColorStop(0.5, '#0c1220');
  grad.addColorStop(1, '#070a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle pixel grid
  ctx.strokeStyle = 'rgba(245, 210, 107, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Outer gold frame
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 20, 20, W - 40, H - 40, 18);
  ctx.stroke();

  // Header Banner
  roundRectPath(ctx, 44, 44, W - 88, 244, 16);
  ctx.fillStyle = 'rgba(15, 21, 36, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 210, 107, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#f5d26b';
  ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillText('🏆 神竿钓王 · 本轮爆护战报', 72, 102);

  const elapsedMin = Math.max(1, Math.round((Date.now() - lw.startedAt) / 60000));
  ctx.fillStyle = '#9db0cc';
  ctx.font = '18px "Microsoft YaHei", sans-serif';
  ctx.fillText(
    `钓场：${sea.name}   ·   装备：${rod.name} (战力 ${computeGearPower(state)})   ·   本轮耗时 ${elapsedMin} 分钟`,
    72,
    138
  );

  // Big Summary Metrics
  const topStats = [
    { label: '本轮总估值', val: `💰 ${lw.totalValue.toLocaleString()}`, color: '#ffd866' },
    { label: '本轮入护总数', val: `🐟 ${lw.totalCaught} 条`, color: '#6ef0ff' },
    { label: '奇珍编号星鱼', val: `✨ ${starFishes.length} 条`, color: '#ff6ba8' },
    {
      label: '三重保底进度',
      val: `箱${state.pity.chest}/${PITY_MAX.chest} · SSR${state.pity.ssr}/${PITY_MAX.ssr}`,
      color: '#c77dff'
    }
  ];

  topStats.forEach((st, i) => {
    const sx = 72 + i * 240;
    const sy = 158;
    roundRectPath(ctx, sx, sy, 224, 72, 10);
    ctx.fillStyle = 'rgba(8, 12, 22, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#8fa0bd';
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillText(st.label, sx + 14, sy + 24);
    ctx.fillStyle = st.color;
    ctx.font = 'bold 21px "Consolas", "Microsoft YaHei", sans-serif';
    ctx.fillText(st.val, sx + 14, sy + 56);
  });

  // Live Probability Bar inside header
  ctx.fillStyle = '#b9c6db';
  ctx.font = 'bold 15px "Consolas", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    `当前实时概率：N ${rates.N.toFixed(1)}%   ·   R ${rates.R.toFixed(1)}%   ·   SR ${rates.SR.toFixed(
      1
    )}%   ·   SSR ${rates.SSR.toFixed(1)}%   ·   UR ${rates.UR.toFixed(
      1
    )}%   ·   编号星鱼 ${rates.starFishPct.toFixed(1)}%`,
    72,
    264
  );

  // Section 1: Colored Fish Cards Wall
  let cursorY = 324;
  ctx.fillStyle = '#f5d26b';
  ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
  ctx.fillText(`📦 本轮渔护出货墙（共 ${stacks.length} 组品阶鱼卡）`, startX, cursorY);
  cursorY += 22;

  if (stacks.length === 0) {
    roundRectPath(ctx, startX, cursorY, W - startX * 2, 120, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.fillStyle = '#9aa8c4';
    ctx.font = '20px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('当前渔护为空，快去抛竿或开启悠闲守竿爆护吧！', W / 2, cursorY + 66);
    ctx.textAlign = 'left';
    cursorY += 140;
  } else {
    stacks.forEach((st, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * (cardW + gap);
      const cy = cursorY + row * (cardH + gap);
      const sp = FISH_MAP[st.fishId];
      const gm = FISH_GRADES[st.grade];

      roundRectPath(ctx, cx, cy, cardW, cardH, 12);
      ctx.fillStyle = 'rgba(13, 18, 30, 0.94)';
      ctx.fill();
      ctx.strokeStyle = gm.color;
      ctx.lineWidth = st.grade === 'UR' || st.grade === 'SSR' ? 2.5 : 1.6;
      ctx.stroke();

      // Grade pill
      roundRectPath(ctx, cx + 10, cy + 10, 48, 24, 6);
      ctx.fillStyle = gm.color;
      ctx.fill();
      ctx.fillStyle = '#090c14';
      ctx.font = 'bold 14px "Consolas", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(gm.label, cx + 34, cy + 27);
      ctx.textAlign = 'left';

      // Count badge
      ctx.fillStyle = '#fff5cc';
      ctx.font = 'bold 16px "Consolas", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`×${st.count}`, cx + cardW - 12, cy + 27);
      ctx.textAlign = 'left';

      // Fish pixel sprite
      drawFishSpriteOnCanvas(ctx, st.fishId, cx + cardW * 0.5, cy + 74, 152, 74, {
        isShiny: st.shinyCount > 0,
        glowColor: gm.color
      });

      // Name & total value
      ctx.fillStyle = '#f8f5ec';
      ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
      ctx.fillText(sp ? sp.name : st.fishId, cx + 12, cy + 132);

      ctx.fillStyle = '#ffd866';
      ctx.font = 'bold 14px "Consolas", sans-serif';
      ctx.fillText(`💰 ${st.totalValue.toLocaleString()}`, cx + 12, cy + 153);

      ctx.fillStyle = '#8fa3c4';
      ctx.font = '13px "Consolas", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`最重 ${st.bestWeightKg.toFixed(1)}kg`, cx + cardW - 12, cy + 153);
      ctx.textAlign = 'left';
    });
    cursorY += stackRows * (cardH + gap) + 18;
  }

  // Section 2: Unique 6-digit Numbered Star Fish Cards
  if (starFishes.length > 0) {
    ctx.fillStyle = '#ff7ab8';
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillText(`✨ 唯一编号奇珍星鱼（${starFishes.length} 条）`, startX, cursorY + 12);
    cursorY += 32;

    const sCardW = 312;
    const sCardH = 122;
    starFishes.forEach((sf, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const sx = startX + col * (sCardW + 16);
      const sy = cursorY + row * (sCardH + 14);
      const tier = getStarScoreTier(sf.score);

      roundRectPath(ctx, sx, sy, sCardW, sCardH, 12);
      ctx.fillStyle = 'rgba(20, 14, 34, 0.94)';
      ctx.fill();
      ctx.strokeStyle = tier.border;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      drawFishSpriteOnCanvas(ctx, sf.baseFishId, sx + 66, sy + 64, 108, 72, {
        isShiny: true,
        glowColor: tier.color
      });

      ctx.fillStyle = tier.color;
      ctx.font = 'bold 15px "Consolas", sans-serif';
      ctx.fillText(`${sf.serial}  [${sf.score}分 · ${tier.label}]`, sx + 124, sy + 32);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
      ctx.fillText(sf.name, sx + 124, sy + 64);

      ctx.fillStyle = '#ffd866';
      ctx.font = 'bold 15px "Consolas", sans-serif';
      ctx.fillText(`${sf.weightKg.toFixed(1)}kg · 💰 ${sf.valueCoins.toLocaleString()}`, sx + 124, sy + 96);
    });
  }

  // Footer Signature
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.3)';
  ctx.beginPath();
  ctx.moveTo(48, H - 76);
  ctx.lineTo(W - 48, H - 76);
  ctx.stroke();

  const now = new Date();
  ctx.fillStyle = '#9aa8c4';
  ctx.font = '16px "Consolas", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    `生成时间：${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`,
    54,
    H - 42
  );

  ctx.fillStyle = '#f5d26b';
  ctx.font = 'bold 19px Georgia, "Microsoft YaHei", serif';
  ctx.textAlign = 'right';
  ctx.fillText(`神竿钓王 Trophy Angler ${APP_VERSION} · ${AUTHOR_SIGNATURE}`, W - 54, H - 42);

  return canvas.toDataURL('image/png');
}

export function triggerDownloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
