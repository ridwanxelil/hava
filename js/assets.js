/* images/ ve icons/ klasörlerinden dosya yükleme */
'use strict';

const CONDITIONS = {
  'gunesli':         { label: 'Güneşli',          alias: ['acik', 'sunny', 'clear', 'gunseli'] },
  'az-bulutlu':      { label: 'Az bulutlu',       alias: ['mostlysunny', 'haze', 'puslu'] },
  'parcali-bulutlu': { label: 'Parçalı bulutlu',  alias: ['partlycloudy'] },
  'bulutlu':         { label: 'Bulutlu',          alias: ['cloudy', 'overcast', 'cokbulutlu'] },
  'sisli':           { label: 'Sisli',            alias: ['fog', 'mist'] },
  'yagmurlu':        { label: 'Yağmurlu',         alias: ['rain', 'rainy'] },
  'saganak':         { label: 'Sağanak',          alias: ['shower', 'heavyrain'] },
  'gok-gurultulu':   { label: 'Gök gürültülü',    alias: ['thunder', 'thunderstorm', 'storm', 'firtina'] },
  'karli':           { label: 'Karlı',            alias: ['snow', 'snowy'] },
  'karla-karisik':   { label: 'Karla karışık',    alias: ['sleet'] },
  'ruzgarli':        { label: 'Rüzgarlı',         alias: ['wind', 'windy'] }
};

const Assets = {
  backgrounds: new Map(),   // dosya adı -> ImageBitmap
  icons: new Map(),         // hava durumu anahtarı -> { frames, fps }
  iconFps: 30,

  async init() {
    await this.addBackground('varsayilan', await (await fetch(window.VARSAYILAN_BG)).blob());
    if (window.KLASOR?.length) await this.loadPrepared();
    else if (location.protocol.startsWith('http')) await this.loadFromServer();
  },

  /* Programa gömülü fotoğraf ve ikonlar (js/klasor.js) */
  async loadPrepared() {
    const files = [];
    for (const { dir, name, type, data } of window.KLASOR) {
      files.push({ dir, name, blob: await (await fetch(`data:${type};base64,${data}`)).blob() });
    }
    window.KLASOR = null;
    await this.load(files);
  },

  /* Yerel sunucu ile açıldıysa klasörler otomatik okunur */
  async loadFromServer() {
    const list = async dir => {
      try {
        const res = await fetch(dir + '/');
        if (!res.ok) return [];
        const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
        return [...doc.querySelectorAll('a')]
          .map(a => a.getAttribute('href'))
          .filter(h => /\.(jpe?g|png|webp|webm|mp4)$/i.test(h))
          .map(h => ({ name: decodeURIComponent(h.split('/').pop()), url: dir + '/' + h.split('/').pop() }));
      } catch { return []; }
    };
    const files = [];
    for (const dir of ['images', 'icons']) {
      for (const f of await list(dir)) {
        files.push({ dir, name: f.name, blob: await (await fetch(f.url)).blob() });
      }
    }
    await this.load(files);
  },

  /* Klasör seçici ile gelen dosyalar */
  async loadFromPicker(fileList) {
    const files = [];
    for (const file of fileList) {
      const parts = file.webkitRelativePath.split('/');
      const dir = parts[parts.length - 2];
      if (dir === 'images' || dir === 'icons') files.push({ dir, name: file.name, blob: file });
    }
    await this.load(files);
    return files.length;
  },

  async load(files) {
    this.errors = [];
    files.sort((a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true }));
    for (const f of files) {
      try {
        if (f.dir === 'images' && /\.(jpe?g|png|webp)$/i.test(f.name)) {
          await this.addBackground(f.name, f.blob);
        } else if (f.dir === 'icons' && /\.(webm|mp4|webp|png)$/i.test(f.name)) {
          const key = this.matchCondition(f.name);
          const isVideo = /\.(webm|mp4)$/i.test(f.name);
          if (!key) this.errors.push(f.name + ' (ad eşleşmedi)');
          else if (isVideo) this.icons.set(key, { ...await this.decodeVideo(f.blob), video: true });
          else if (!this.icons.get(key)?.video) {      // aynı durum için video varsa o kullanılır
            this.icons.set(key, await this.decodeImage(f.blob, f.name));
          }
        }
      } catch {
        this.errors.push(f.name + ' (okunamadı)');
      }
    }
  },

  /* Büyük fotoğraflar 1920x1080'i kaplayacak boyuta küçültülür (bellek tasarrufu) */
  async addBackground(name, blob) {
    let image = await createImageBitmap(blob);
    const scale = Math.max(1920 / image.width, 1080 / image.height);
    if (scale < 1) {
      const small = await createImageBitmap(image, {
        resizeWidth: Math.round(image.width * scale),
        resizeHeight: Math.round(image.height * scale),
        resizeQuality: 'high'
      });
      image.close();
      image = small;
    }
    this.backgrounds.set(name, image);
  },

  /* Otomatik seçim: 1. kanvas 1. görsel, 2. kanvas 2. görsel... (biterse başa döner) */
  autoBackground(index) {
    const names = [...this.backgrounds.keys()].filter(n => n !== 'varsayilan')
      .sort((a, b) => a.localeCompare(b, 'tr', { numeric: true }));
    return names[Math.max(0, index) % names.length] || 'varsayilan';
  },

  matchCondition(fileName) {
    const plain = s => s.toLocaleLowerCase('tr')
      .replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c])
      .replace(/[^a-z]/g, '');
    const name = plain(fileName.replace(/\.[^.]+$/, ''));
    return Object.keys(CONDITIONS)
      .find(k => [k, ...CONDITIONS[k].alias].some(a => plain(a) === name));
  },

  /* Hareketli (veya sabit) WebP/PNG ikonu karelere ayırır: en fazla ilk 10 sn, 128 px */
  async decodeImage(blob, name) {
    const type = /\.png$/i.test(name) ? 'image/png' : 'image/webp';
    const decoder = new ImageDecoder({ data: await blob.arrayBuffer(), type });
    await decoder.tracks.ready;
    await decoder.completed;
    const total = decoder.tracks.selectedTrack.frameCount;
    const limit = 10 * this.iconFps;
    const frames = [];
    let end = 0;                                     // saniye
    for (let i = 0; i < total && frames.length < limit; i++) {
      const { image } = await decoder.decode({ frameIndex: i });
      end += (image.duration || 0) / 1e6 || 1 / this.iconFps;
      const count = Math.min(limit, Math.round(end * this.iconFps)) - frames.length;
      if (count > 0) {
        const scale = Math.min(1, 128 / image.displayWidth);
        const bitmap = await createImageBitmap(image, {
          resizeWidth: Math.round(image.displayWidth * scale),
          resizeHeight: Math.round(image.displayHeight * scale),
          resizeQuality: 'high'
        });
        for (let n = 0; n < count; n++) frames.push(bitmap);
      }
      image.close();
    }
    decoder.close();
    return { frames, fps: this.iconFps };
  },

  /* Videoyu karelere ayırır: önizleme ve render birebir aynı, takılmasız olur */
  async decodeVideo(blob) {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = URL.createObjectURL(blob);
    const once = ev => new Promise((ok, fail) => {
      video.addEventListener(ev, ok, { once: true });
      video.addEventListener('error', fail, { once: true });
    });
    await once('loadeddata');
    if (!isFinite(video.duration)) {          // bazı webm dosyalarında süre bilgisi yoktur
      video.currentTime = 1e7;
      await once('seeked');
    }
    const length = Math.min(video.duration || 1, 6);
    const scale = Math.min(1, 256 / video.videoWidth);
    const count = Math.max(1, Math.floor(length * this.iconFps));
    const frames = [];
    for (let i = 0; i < count; i++) {
      const seeked = once('seeked');
      video.currentTime = (i + 0.5) / this.iconFps;
      await seeked;
      frames.push(await createImageBitmap(video, {
        resizeWidth: Math.round(video.videoWidth * scale),
        resizeHeight: Math.round(video.videoHeight * scale)
      }));
    }
    URL.revokeObjectURL(video.src);
    return { frames, fps: this.iconFps };
  }
};
