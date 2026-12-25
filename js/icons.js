/* Hava durumu ikonu: icons/ içinde dosya (video veya hareketli resim) varsa o, yoksa kodla çizilen hareketli yedek */
'use strict';

function drawIcon(ctx, key, x, y, w, h, t) {
  const video = Assets.icons.get(key);
  if (video) {
    const frame = video.frames[Math.floor(t * video.fps) % video.frames.length];
    const s = Math.min(w / frame.width, h / frame.height);
    ctx.drawImage(frame, x + (w - frame.width * s) / 2, y + (h - frame.height * s) / 2,
                  frame.width * s, frame.height * s);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / 96, h / 84);
  drawFallback(ctx, key, t);
  ctx.restore();
}

function drawFallback(ctx, key, t) {
  const circle = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };

  const sun = (x, y, r) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.6);
    ctx.strokeStyle = '#efa62f';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath(); ctx.moveTo(r + 4, 0); ctx.lineTo(r + 10, 0); ctx.stroke();
    }
    ctx.fillStyle = '#fbc445';
    circle(0, 0, r);
    ctx.restore();
  };

  const cloud = (x, y, s, color) => {
    ctx.save();
    ctx.translate(x + Math.sin(t * 1.4 + x) * 2, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(-18, 6, 14, 0, Math.PI * 2);
    ctx.arc(2, -5, 19, 0, Math.PI * 2);
    ctx.arc(22, 6, 14, 0, Math.PI * 2);
    ctx.rect(-18, 6, 40, 14);
    ctx.fill();
    ctx.restore();
  };

  const fall = (snow, count) => {
    ctx.strokeStyle = '#3f8fd0';
    ctx.lineWidth = 3;
    for (let i = 0; i < count; i++) {
      const p = (t * (snow ? 0.6 : 1.6) + i * 0.37) % 1;
      const x = 22 + i * (52 / count), y = 56 + p * 24;
      if (snow === true || (snow === 'mix' && i % 2)) {
        ctx.fillStyle = '#7fb6dd';
        circle(x + Math.sin(t * 2 + i) * 2, y, 3);
      } else {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 7); ctx.stroke();
      }
    }
  };

  const lines = (color, ys) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ys.forEach((y, i) => {
      const dx = Math.sin(t * 2 + i * 1.7) * 6;
      ctx.beginPath(); ctx.moveTo(16 + dx, y); ctx.lineTo(76 + dx, y); ctx.stroke();
    });
  };

  switch (key) {
    case 'gunesli':         sun(48, 42, 20); break;
    case 'az-bulutlu':      sun(52, 36, 20); cloud(32, 56, 0.6, '#dbe5ed'); break;
    case 'parcali-bulutlu': sun(62, 28, 16); cloud(42, 46, 1, '#b9cad8'); break;
    case 'sisli':           cloud(48, 30, 0.9, '#c3d0da'); lines('#9fb0bf', [54, 65, 76]); break;
    case 'yagmurlu':        cloud(48, 34, 1.1, '#8ba4b9'); fall(false, 4); break;
    case 'saganak':         cloud(48, 34, 1.15, '#647f96'); fall(false, 7); break;
    case 'karli':           cloud(48, 34, 1.1, '#a9bccb'); fall(true, 5); break;
    case 'karla-karisik':   cloud(48, 34, 1.1, '#8ba4b9'); fall('mix', 6); break;
    case 'ruzgarli':        cloud(56, 26, 0.7, '#b9cad8'); lines('#6f93b0', [46, 60, 74]); break;
    case 'gok-gurultulu':
      cloud(48, 32, 1.15, '#566f86');
      if (t % 1.6 < 1.2) {
        ctx.fillStyle = '#f7b71d';
        ctx.beginPath();
        [[50, 48], [38, 68], [47, 68], [42, 83], [62, 60], [52, 60], [58, 48]]
          .forEach(([px, py]) => ctx.lineTo(px, py));
        ctx.fill();
      }
      break;
    default:                cloud(56, 28, 0.9, '#6b8ba6'); cloud(44, 46, 1.1, '#d3dee8');
  }
}
