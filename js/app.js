/* Kontrol paneli, kanvas kartları ve oynatıcı */
'use strict';

const $ = id => document.getElementById(id);
const STORE_KEY = 'hava-studyo-v3';

const emptyRow = name => ({ name, condition: 'bulutlu', high: 0, low: 0, next: 0 });
const upper = name => Weather.cityKey(name);

const baseScene = () => ({ duration: 9, enabled: true, background: 'auto' });

/* Bölge kanvası: şehirler bugün yüksek/düşük + yarın yüksek */
const regionScene = region => ({
  ...baseScene(), template: 'multi', region: region.name, text: {},
  rows: region.cities.map(([name]) => emptyRow(upper(name)))
});

/* Tek şehir kanvası: 4 günlük tahmin */
const singleScene = (city = 'Diyarbakır') => ({
  ...baseScene(), template: 'single', city: upper(city), text: {}, rows: [],
  days: Array.from({ length: 4 }, () => emptyRow('—'))
});

/* Seçili şablonun satır listesi */
const listOf = s => s.template === 'single' ? s.days : s.rows;

const defaultProject = () => ({
  language: 'kurmanci', languageVersion: 1, fade: 0.8, fps: 30, animIn: 'center', animOut: 'center', animVersion: 1, bgEffect: 'zoomIn', startDay: 1, startDayVersion: 1, autoFetch: true,
  orderVersion: ORDER_VERSION,
  scenes: SCENE_ORDER.map(name => {
    const region = REGIONS.find(r => r.name === name);
    return region ? regionScene(region) : singleScene(name);
  })
});

let project = defaultProject();
let selected = 0, time = 0, playing = false, last = 0, busy = false;

const stage = $('stage').getContext('2d');
const scene = () => project.scenes[selected];

/* ---------- Kayıt ---------- */
/* Eski kayıtları yeni yayın sırasına ve "Ortadoğu" adına bir kez taşır; diğer ayarlar korunur */
function upgrade(p) {
  /* v1.9.0: ortadan açılma ve arka plan yakınlaştırma varsayılan */
  if (!p.animVersion) Object.assign(p, { animIn: 'center', animOut: 'center', bgEffect: 'zoomIn', animVersion: 1 });
  /* v1.8.2: varsayılan dil Kurmancî; eski kayıtlar bir kez taşınır */
  if (!p.languageVersion) Object.assign(p, { language: 'kurmanci', languageVersion: 1 });
  /* v1.8.1: varsayılan ilk gün "Yarın"; eski kayıtlar bir kez taşınır */
  if (!p.startDayVersion) Object.assign(p, { startDay: 1, startDayVersion: 1 });
  if (p.orderVersion === ORDER_VERSION) return p;
  p.scenes.forEach(s => { if (s.region === 'Yurt Dışı') s.region = 'Ortadoğu'; });
  delete p.texts?.regions?.['Yurt Dışı'];
  const order = SCENE_ORDER.map(upper);
  const rank = s => {
    const i = order.indexOf(upper(s.template === 'single' ? s.city : s.region));
    return i < 0 ? order.length : i;
  };
  p.scenes.sort((a, b) => rank(a) - rank(b));
  p.orderVersion = ORDER_VERSION;
  return p;
}

function isProject(p) {
  return p && Array.isArray(p.scenes) && p.scenes.length &&
         p.scenes.every(s => Array.isArray(s.rows) && s.duration > 0);
}

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(project)); }
  catch { $('saveInfo').textContent = 'Otomatik kayıt yapılamıyor; "Projeyi kaydet" kullanın.'; }
}

function restore() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORE_KEY));
    if (isProject(stored)) project = upgrade(stored);
  } catch { /* kayıt yoksa varsayılanlar kullanılır */ }
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/* ---------- Görünüm ---------- */
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* Seçili kanvasın, her şeyin ekranda olduğu anı */
const holdTime = s => Timeline.startOf(project, s) + s.duration / 2;

function paint() {
  const total = Timeline.total(project);
  if (!playing && !scene().enabled) {
    stage.setTransform(1920 / BASE_W, 0, 0, 1080 / BASE_H, 0, 0);
    drawScene(stage, scene(), scene().duration / 2, false, 0, project.language);
  } else {
    Timeline.draw(stage, project, time);
  }
  Media.sync(project, time, playing);
  $('seek').value = total ? time / total : 0;
  $('time').textContent = `${clock(time)} / ${clock(total)}`;
}

function thumbnail(canvas, s) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / BASE_W, 0, 0, canvas.height / BASE_H, 0, 0);
  drawScene(ctx, s, s.duration / 2, false, 0, project.language);
}

const cardLabel = (s, i) => `${i + 1}. ${localize(s, project.language).title}, ${s.duration} sn`;

function renderCards() {
  $('cards').replaceChildren(...project.scenes.map((s, i) => {
    const card = document.createElement('button');
    card.className = 'card' + (i === selected ? ' active' : '') + (s.enabled ? '' : ' off');
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 180;
    const label = document.createElement('span');
    label.textContent = cardLabel(s, i);
    card.append(canvas, label);
    card.onclick = () => select(i);
    thumbnail(canvas, s);
    return card;
  }));
}

/* Yazarken yalnızca seçili kartı ve sahneyi yeniler */
function changed() {
  const card = $('cards').children[selected];
  if (card) {
    thumbnail(card.firstChild, scene());
    card.lastChild.textContent = cardLabel(scene(), selected);
    card.classList.toggle('off', !scene().enabled);
  }
  time = Math.min(time, Timeline.total(project));
  save();
  paint();
}

function element(tag, props) {
  return Object.assign(document.createElement(tag), props);
}

function rowEditor(row, index) {
  const single = scene().template === 'single';
  const wrap = element('div', { className: 'row' });
  const top = element('div', { className: 'top' });
  const temps = element('div', { className: 'temps' });

  const bind = (input, key, numeric) => {
    input.value = row[key];
    input.oninput = () => {
      if (numeric && input.value === '') return;
      row[key] = numeric ? Number(input.value) : input.value;
      changed();
    };
    return input;
  };

  const name = bind(element('input', { ariaLabel: single ? 'Gün adı' : 'Şehir adı' }), 'name');
  if (single && row.date) {
    name.value = localize(scene(), project.language).days[index].name;
    name.readOnly = true;
    name.title = 'Gün adı tarihe göre otomatik';
  }
  const condition = element('select', { ariaLabel: 'Hava durumu' });
  for (const [key, c] of Object.entries(CONDITIONS)) condition.add(new Option(c.label, key));
  bind(condition, 'condition');
  const remove = element('button', { textContent: '✕', title: 'Satırı sil' });
  remove.onclick = () => { listOf(scene()).splice(index, 1); renderPanel(); changed(); };
  top.append(name, condition, remove);

  const fields = [['high', 'En yüksek'], ['low', 'En düşük']];
  if (!single) fields.push(['next', '2. gün']);
  for (const [key, label] of fields) {
    const l = element('label', { textContent: label });
    l.append(bind(element('input', { type: 'number' }), key, true));
    temps.append(l);
  }
  wrap.append(top, temps);
  return wrap;
}

function renderPanel() {
  const s = scene();
  const single = s.template === 'single';
  $('template').value = single ? 'single' : 'multi';
  document.querySelectorAll('.single-only').forEach(el => el.hidden = !single);
  document.querySelectorAll('.multi-only').forEach(el => el.hidden = single);
  $('rowsHeading').textContent = single ? 'Günler' : 'Şehirler';
  $('addRow').textContent = single ? '+ Gün ekle' : '+ Şehir ekle';
  $('city').value = s.city || '';
  $('duration').value = s.duration;
  const auto = localize({ ...s, text: {} }, project.language);
  for (const key of ['title', 'day1', 'day2']) {
    $(key).value = s.text?.[project.language]?.[key] || '';
    $(key).placeholder = auto[key];
  }
  $('language').value = project.language;
  $('enabled').checked = s.enabled;
  $('fade').value = project.fade;
  $('fps').value = project.fps;
  for (const key of ['animIn', 'animOut', 'bgEffect']) $(key).value = project[key];
  $('startDay').value = project.startDay || 0;
  $('autoFetch').checked = project.autoFetch !== false;

  const names = [...Assets.backgrounds.keys()];
  $('background').replaceChildren(new Option('Otomatik (sıraya göre)', 'auto'), ...names.map(n => new Option(n, n)));
  if (s.background !== 'auto' && !names.includes(s.background)) $('background').add(new Option(s.background + ' (yüklü değil)', s.background));
  $('background').value = s.background;

  $('rows').replaceChildren(...listOf(s).map(rowEditor));
  $('addRow').disabled = listOf(s).length >= ROW_TOPS.length;
}

function renderAssetInfo() {
  const images = Assets.backgrounds.size - 1;
  let info = `${images} arka plan, ${Assets.icons.size} ikon yüklü.`;
  if (!images) info = 'Fotoğraflarınız yüklenmedi. Programı BASLAT.bat ile açın veya "Proje klasörünü seç" düğmesine basın.';
  if (Assets.errors?.length) info += ' Sorunlu: ' + Assets.errors.join(', ');
  $('status').textContent = images ? '' : info;
  $('assetInfo').textContent = info;
}

function refresh() {
  renderPanel();
  renderCards();
  save();
  paint();
}

function select(i) {
  stop();
  selected = i;
  time = holdTime(scene());
  refresh();
}

/* ---------- Oynatıcı ---------- */
function stop() {
  playing = false;
  $('play').textContent = '▶ Oynat';
  Media.sync(project, time, false);
}

function tick(now) {
  if (!playing) return;
  time += Math.max(0, now - last) / 1000;
  last = now;
  if (time >= Timeline.total(project)) { time = Timeline.total(project); stop(); }
  paint();
  if (playing) requestAnimationFrame(tick);
}

$('play').onclick = () => {
  if (playing) return stop();
  if (time >= Timeline.total(project) - 0.05) time = 0;
  playing = true;
  $('play').textContent = '❚❚ Duraklat';
  last = performance.now();
  requestAnimationFrame(tick);
};

$('restart').onclick = () => {
  stop();
  time = 0;
  $('play').click();
};

$('seek').oninput = e => {
  stop();
  time = Number(e.target.value) * Timeline.total(project);
  paint();
};

/* ---------- Panel olayları ---------- */
$('duration').onchange = e => {
  scene().duration = Math.min(120, Math.max(1, Number(e.target.value) || 9));
  e.target.value = scene().duration;
  time = holdTime(scene());
  changed();
};
for (const key of ['title', 'day1', 'day2']) {
  $(key).oninput = e => {
    scene().text ||= {};
    (scene().text[project.language] ||= {})[key] = e.target.value;
    changed();
  };
}
$('city').onchange = e => {
  scene().city = upper(e.target.value);
  if (forecast) Weather.apply(project, forecast, project.startDay);
  refresh();
};
$('language').onchange = e => { project.language = e.target.value; refresh(); };
$('template').onchange = e => {
  const s = scene();
  s.template = e.target.value;
  if (s.template === 'single') {
    s.city ||= upper('Diyarbakır');
    s.days ||= singleScene().days;
  }
  renderPanel();
  changed();
};
$('enabled').onchange = e => { scene().enabled = e.target.checked; time = holdTime(scene()); changed(); };
$('background').onchange = e => { scene().background = e.target.value; changed(); };
$('fade').onchange = e => { project.fade = Math.min(3, Math.max(0, Number(e.target.value) || 0)); changed(); };
$('fps').onchange = e => { project.fps = Number(e.target.value); changed(); };
for (const key of ['animIn', 'animOut', 'bgEffect']) {
  $(key).onchange = e => { project[key] = e.target.value; renderCards(); changed(); };
}
$('applyDuration').onclick = () => { project.scenes.forEach(s => s.duration = scene().duration); refresh(); };

$('bgFile').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    await Assets.addBackground(file.name, file);
    scene().background = file.name;
    renderAssetInfo();
    refresh();
  } catch { $('status').textContent = 'Bu görsel okunamadı.'; }
  e.target.value = '';
};

$('addRow').onclick = () => {
  const name = scene().template === 'single' ? 'GÜN' : 'ŞEHİR';
  listOf(scene()).push({ name, condition: 'gunesli', high: 0, low: 0, next: 0 });
  renderPanel();
  changed();
};

$('pickFolder').onclick = () => $('folderInput').click();
$('folderInput').onchange = async e => {
  $('assetInfo').textContent = 'Dosyalar yükleniyor…';
  const count = await Assets.loadFromPicker(e.target.files);
  await Media.load([...e.target.files]
    .filter(f => f.webkitRelativePath.split('/').at(-2) === 'assets')
    .map(f => ({ name: f.name, blob: f })));
  renderAssetInfo();
  if (!count) $('assetInfo').textContent = 'Seçilen klasörde images veya icons bulunamadı.';
  refresh();
  e.target.value = '';
};

/* ---------- Hava verisi ---------- */
let forecast = null;

async function updateWeather() {
  $('fetchWeather').disabled = $('render').disabled = true;
  $('weatherInfo').textContent = 'Veriler alınıyor…';
  try {
    forecast = await Weather.fetchAll();
    Weather.apply(project, forecast, Number(project.startDay) || 0);
    $('weatherInfo').textContent = `${forecast.size} şehir güncellendi (${new Date().toLocaleTimeString('tr-TR')}).`;
    refresh();
  } catch (error) {
    $('weatherInfo').textContent = 'Veri alınamadı, ekrandaki dereceler güncel değil: ' + error.message;
  }
  $('fetchWeather').disabled = $('render').disabled = false;
}

$('fetchWeather').onclick = updateWeather;
$('autoFetch').onchange = e => { project.autoFetch = e.target.checked; save(); };
$('startDay').onchange = e => {
  project.startDay = Number(e.target.value);
  if (forecast) Weather.apply(project, forecast, project.startDay);
  refresh();
  if (!forecast) updateWeather();
};

/* ---------- Kanvas kartları ---------- */
$('addSingle').onclick = () => { project.scenes.push(singleScene()); select(project.scenes.length - 1); };
$('addScene').onclick = () => { project.scenes.push(regionScene({ name: 'YENİ BÖLGE', cities: [['ŞEHİR']] })); select(project.scenes.length - 1); };
$('copyScene').onclick = () => { project.scenes.splice(selected + 1, 0, structuredClone(scene())); select(selected + 1); };
$('deleteScene').onclick = () => {
  if (project.scenes.length === 1 || !confirm(`${selected + 1}. kanvas silinsin mi?`)) return;
  project.scenes.splice(selected, 1);
  select(Math.min(selected, project.scenes.length - 1));
};
function move(step) {
  const to = selected + step;
  if (to < 0 || to >= project.scenes.length) return;
  const [s] = project.scenes.splice(selected, 1);
  project.scenes.splice(to, 0, s);
  select(to);
}
$('moveLeft').onclick = () => move(-1);
$('moveRight').onclick = () => move(1);

/* ---------- Excel metinleri ---------- */
$('exportTexts').onclick = async () => {
  try {
    download(await TextSheet.export(project), 'hava-metinleri.xlsx');
  } catch (error) { $('textsInfo').textContent = 'Dışa aktarılamadı: ' + error.message; }
};
$('importTexts').onclick = () => $('textsInput').click();
$('textsInput').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const count = await TextSheet.import(project, file);
    $('textsInfo').textContent = count ? `${count} metin güncellendi.` : 'Dosyada değişen metin yok.';
    refresh();
  } catch (error) { $('textsInfo').textContent = 'İçe aktarılamadı: ' + error.message; }
  e.target.value = '';
};

/* ---------- Proje dosyası ---------- */
$('saveJson').onclick = () =>
  download(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }), 'hava-projesi.json');
$('loadJson').onclick = () => $('jsonInput').click();
$('jsonInput').onchange = async e => {
  try {
    const loaded = JSON.parse(await e.target.files[0].text());
    if (!isProject(loaded)) throw new Error();
    project = upgrade(loaded);
    select(0);
  } catch { $('status').textContent = 'Bu dosya geçerli bir proje değil.'; }
  e.target.value = '';
};

/* ---------- Render ---------- */
$('render').onclick = async () => {
  if (busy) return;
  if (!forecast && !confirm('Hava verisi bu oturumda güncellenmedi. Yine de video oluşturulsun mu?')) return;
  stop();
  busy = true;
  const locked = [$('panel'), $('cardBar'), $('cards')];
  locked.forEach(el => el.inert = true);
  $('render').disabled = $('restart').disabled = $('play').disabled = $('seek').disabled = $('language').disabled = true;
  $('cancel').hidden = $('progress').hidden = false;
  $('status').textContent = 'Video hazırlanıyor, sekmeyi açık ve önde tutun…';
  const done = [];
  Renderer.cancelled = false;
  try {
    const languages = Object.entries(LANGS);
    for (const [n, [language, { label }]] of languages.entries()) {
      const result = await Renderer.render({ ...project, language }, p => {
        $('progress').value = (n + p) / languages.length;
        $('status').textContent = `${label} videosu (${n + 1}/${languages.length}): %${Math.round(p * 100)}`;
      });
      if (!result) break;
      download(result.blob, `hava-durumu-${language}-1080p.mp4`);
      done.push(label + (result.codec === 'vp9' ? ' (VP9)' : '') + (result.audio === 'opus' ? ' (Opus ses)' : ''));
    }
    $('status').textContent = (Renderer.cancelled ? 'Render iptal edildi. ' : '') +
      (done.length ? 'İndirilen videolar: ' + done.join(', ') + '.' : '');
  } catch (error) {
    $('status').textContent = 'Video oluşturulamadı: ' + error.message;
  }
  busy = false;
  locked.forEach(el => el.inert = false);
  $('render').disabled = $('restart').disabled = $('play').disabled = $('seek').disabled = $('language').disabled = false;
  $('cancel').hidden = $('progress').hidden = true;
};
$('cancel').onclick = () => { Renderer.cancelled = true; };

/* ---------- Başlangıç ---------- */
(async () => {
  restore();
  await Assets.init();
  Media.onFrame = () => { if (!playing && !busy) paint(); };
  await Media.loadPrepared();
  renderAssetInfo();
  select(0);
  if (Media.missing().length) $('status').textContent = 'Eksik medya (assets klasörü): ' + Media.missing().join(', ');
  if (project.autoFetch !== false) await updateWeather();
})();
