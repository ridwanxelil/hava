/* Kanvas çizimi: aynı fonksiyon önizleme, küçük kartlar ve video render için kullanılır */
'use strict';

const BASE_W = 1914, BASE_H = 1075;          // özgün tasarımın ölçüleri
const ROW_TOPS = [240, 358, 476, 595, 713, 833];
const TIMING = { fade: 0.6, stagger: 0.1, textDelay: 0.45, distance: 140 };
const ENTER = TIMING.textDelay + 7 * TIMING.stagger + TIMING.fade;

/* Sistemdeki tek yazı tipi */
const FONT = 'Arial, "Liberation Sans", Helvetica, sans-serif';

const clamp = v => Math.min(1, Math.max(0, v));

/* Katman animasyonu. v: görünürlük (0..1), side: girişte -1, çıkışta 1, c: katmanın merkezi ve yarı genişliği */
function effect(ctx, kind, v, side, c) {
  const rest = 1 - v;
  if (kind === 'center') {                 // ortadan iki yana açılır / ortaya kapanır
    if (rest > 0) {
      ctx.beginPath();
      ctx.rect(c.x - c.half * v, -BASE_H, c.half * 2 * v, BASE_H * 3);
      ctx.clip();
    }
    ctx.globalAlpha *= Math.min(1, v * 3);
    return;
  }
  ctx.globalAlpha *= v;
  if (kind === 'slide') ctx.translate(side * rest * TIMING.distance, 0);
  if (kind === 'rise') ctx.translate(0, -side * rest * 90);
  if (kind === 'zoom') {
    const scale = 0.7 + 0.3 * v;
    ctx.translate(c.x, c.y);
    ctx.scale(scale, scale);
    ctx.translate(-c.x, -c.y);
  }
}

/* Giriş / çıkış durumunu uygular ve çizimi yapar. anim: { animIn, animOut } veya false */
function animated(ctx, time, duration, anim, inAt, outAt, center, paint) {
  let vIn = 1, vOut = 1;
  if (anim) {
    const k = Math.min(1, duration / (ENTER * 2));   // çok kısa sürelerde animasyon hızlanır
    const enter = clamp((time - inAt * k) / (TIMING.fade * k));
    const exit = clamp((time - (duration - ENTER * k + outAt * k)) / (TIMING.fade * k));
    if (anim.animIn !== 'none') vIn = 1 - (1 - enter) ** 3;
    if (anim.animOut !== 'none') vOut = 1 - exit ** 3;
  }
  if (vIn <= 0 || vOut <= 0) return;
  ctx.save();
  if (vIn < 1) effect(ctx, anim.animIn, vIn, -1, center);
  if (vOut < 1) effect(ctx, anim.animOut, vOut, 1, center);
  paint();
  ctx.restore();
}

/* Arka plan hareketi. "mix": her kanvasta sıradaki efekt */
const BG_EFFECTS = ['zoomIn', 'zoomOut', 'panLeft', 'panRight'];
const BG_ZOOM = 0.08;

function box(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function text(ctx, value, x, y, font, color, align = 'left', maxWidth) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value, x, y, maxWidth);
}

function degree(ctx, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(6, 7, 5, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.stroke(new Path2D('M42 8C37 0 19 1 19 16C19 31 37 32 42 24'));
  ctx.restore();
}

function drawBackground(ctx, name, kind, progress) {
  const img = Assets.backgrounds.get(name) || Assets.backgrounds.get('varsayilan');
  const p = clamp(progress);
  let zoom = 1, shift = 0.5;                       // shift: taşan kısmın yatay konumu
  if (kind === 'zoomIn') zoom = 1 + BG_ZOOM * p;
  if (kind === 'zoomOut') zoom = 1 + BG_ZOOM * (1 - p);
  if (kind === 'panLeft' || kind === 'panRight') {
    zoom = 1 + BG_ZOOM;
    shift = kind === 'panLeft' ? p : 1 - p;
  }
  const s = Math.max(BASE_W / img.width, BASE_H / img.height) * zoom;
  ctx.drawImage(img, (BASE_W - img.width * s) * shift, (BASE_H - img.height * s) / 2,
                img.width * s, img.height * s);
}

/* Tek şehir şablonu: üstte şehir adı, altında gün gün tahmin (ölçüler 1920x1080'e göre) */
const SINGLE_TOPS = [245, 363, 481, 600, 718, 836];

function drawSingleCity(ctx, scene, part, clock) {
  part(0, { x: 1111, y: 205, half: 340 }, () => {
    const g = ctx.createLinearGradient(775, 0, 1447, 0);
    g.addColorStop(0, 'rgba(24,52,74,.82)');
    g.addColorStop(1, 'rgba(22,42,58,.96)');
    box(ctx, 775, 174, 672, 62, 31, g);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  }, () => text(ctx, scene.title, 1108, 216, `700 39px ${FONT}`, '#fff', 'center', 630));

  scene.days.slice(0, SINGLE_TOPS.length).forEach((day, i) => {
    const y = SINGLE_TOPS[i];
    part(i + 1, { x: 1028, y: y + 53, half: 425 }, () => {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(1330, y + 2);
      ctx.arc(1394, y + 53, 51, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(1330, y + 104);
      ctx.stroke();
      box(ctx, 611, y, 765, 106, 53, '#fff');
    }, () => {
      text(ctx, day.name, 929, y + 69, `700 41px ${FONT}`, '#000', 'right', 260);
      drawIcon(ctx, day.condition, 1018, y + 11, 100, 86, clock);
      text(ctx, day.high, 1226, y + 74, `700 52px ${FONT}`, '#000', 'right');
      text(ctx, '/', 1236, y + 74, `700 40px ${FONT}`, '#000');
      text(ctx, day.low, 1251, y + 74, `700 31px ${FONT}`, '#714200');
      degree(ctx, 1309, y + 27, '#222');
    });
  });
}

/* Bir kanvasın "time" saniyesindeki görüntüsü. clock: ikon videolarının zamanı */
function drawScene(ctx, source, time, anim, clock, language) {
  const scene = localize(source, language);
  const index = Math.max(0, project.scenes.indexOf(source));
  const d = scene.duration;
  const motion = project.bgEffect === 'mix' ? BG_EFFECTS[index % BG_EFFECTS.length] : project.bgEffect;
  drawBackground(ctx, scene.background === 'auto' ? Assets.autoBackground(index) : scene.background, motion, time / d);
  const part = (i, center, layer, content) => {
    const delay = i * TIMING.stagger;
    animated(ctx, time, d, anim, delay, TIMING.textDelay + delay, center, layer);
    animated(ctx, time, d, anim, TIMING.textDelay + delay, delay, center, content);
  };

  if (scene.template === 'single') {
    ctx.save();
    ctx.scale(BASE_W / 1920, BASE_H / 1080);
    drawSingleCity(ctx, scene, part, clock);
    ctx.restore();
    return;
  }

  part(0, { x: 1133, y: 120, half: 340 }, () => {
    box(ctx, 797, 89, 673, 62, 31, '#264b69');
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  }, () => text(ctx, scene.title, 1130, 130, `700 40px ${FONT}`, '#fff', 'center', 640));

  part(1, { x: 1133, y: 188, half: 340 }, () => box(ctx, 797, 157, 673, 62, 31, '#fff'), () => {
    const font = `700 40px ${FONT}`;
    text(ctx, scene.day1, 1053, 200, font, '#714200', 'center', 240);
    text(ctx, scene.day2, 1307, 200, font, '#714200', 'center', 240);
  });

  scene.rows.slice(0, ROW_TOPS.length).forEach((row, i) => {
    const y = ROW_TOPS[i];
    part(i + 2, { x: 960, y: y + 53, half: 540 }, () => {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(1150, y + 2);
      ctx.arc(1441, y + 53, 51, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(1150, y + 104);
      ctx.stroke();
      box(ctx, 1140, y + 2, 290, 102, [0, 51, 51, 0], 'rgba(29,58,79,.95)');
      box(ctx, 427, y, 768, 106, 53, '#fff');
    }, () => {
      text(ctx, row.name, 749, y + 69, `700 40px ${FONT}`, '#000', 'right', 290);
      drawIcon(ctx, row.condition, 840, y + 12, 96, 84, clock);
      text(ctx, row.high, 1045, y + 73, `700 52px ${FONT}`, '#000', 'right');
      text(ctx, '/', 1055, y + 73, `700 40px ${FONT}`, '#000');
      text(ctx, row.low, 1070, y + 73, `700 31px ${FONT}`, '#714200');
      degree(ctx, 1127, y + 29, '#222');
      text(ctx, row.next, 1348, y + 73, `700 52px ${FONT}`, '#fff', 'right');
      degree(ctx, 1366, y + 29, '#fff');
    });
  });
}

/* Zaman çizelgesi: kanvaslar sırayla, aralarında fade geçişi */
const Timeline = {
  /* Seçili dilin jenerik süresi; kanvaslar bundan sonra başlar */
  intro(project) {
    return Media.durations[project.language] || 0;
  },

  total(project) {
    return project.scenes.filter(s => s.enabled).reduce((sum, s) => sum + s.duration, this.intro(project));
  },

  startOf(project, scene) {
    let start = this.intro(project);
    for (const s of project.scenes) {
      if (s === scene) break;
      if (s.enabled) start += s.duration;
    }
    return start;
  },

  draw(ctx, project, t, video = Media.videos[project.language]) {
    ctx.setTransform(ctx.canvas.width / BASE_W, 0, 0, ctx.canvas.height / BASE_H, 0, 0);
    const list = project.scenes.filter(s => s.enabled);
    if (!list.length) { box(ctx, 0, 0, BASE_W, BASE_H, 0, '#000'); return; }

    const intro = this.intro(project);
    const jingle = () => ctx.drawImage(video, 0, 0, BASE_W, BASE_H);
    if (t < intro) return jingle();

    let i = 0, start = intro;
    while (i < list.length - 1 && t >= start + list[i].duration) start += list[i++].duration;
    const scene = list[i], local = t - start;
    const fade = Math.min(project.fade, scene.duration / 2);

    if ((i > 0 || intro) && local < fade) {
      const prev = list[i - 1];
      if (prev) drawScene(ctx, prev, prev.duration, project, t, project.language);
      else jingle();
      // yeni kanvas ayrı bir katmanda çizilip tek parça olarak belirir
      const layer = this.layer(ctx.canvas);
      const lctx = layer.getContext('2d');
      lctx.setTransform(ctx.getTransform());
      drawScene(lctx, scene, local, project, t, project.language);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = local / fade;
      ctx.drawImage(layer, 0, 0);
      ctx.restore();
    } else {
      drawScene(ctx, scene, local, project, t, project.language);
    }
  },

  layer(like) {
    this.buffer ||= document.createElement('canvas');
    if (this.buffer.width !== like.width || this.buffer.height !== like.height) {
      this.buffer.width = like.width;
      this.buffer.height = like.height;
    }
    return this.buffer;
  }
};
