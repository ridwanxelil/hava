/* Jenerik videoları (assets/z.mp4, assets/k.mp4) ve fon müziği (assets/m.mp3) */
'use strict';

const Media = {
  FILES: { zazaki: 'z.mp4', kurmanci: 'k.mp4', music: 'm.mp3' },
  RATE: 48000,
  FADE_OUT: 1.5,            // videonun sonunda müziğin kısılma süresi (sn)
  urls: {}, buffers: {}, durations: {}, videos: {},
  music: new Audio(),
  onFrame: () => {},

  /* files: [{ name, blob }] */
  async load(files) {
    const audio = new OfflineAudioContext(2, 1, this.RATE);
    for (const [key, file] of Object.entries(this.FILES)) {
      const found = files.find(f => f.name.toLowerCase() === file);
      if (!found) continue;
      try {
        this.buffers[key] = await audio.decodeAudioData(await found.blob.arrayBuffer());
        this.urls[key] = URL.createObjectURL(found.blob);
        if (key === 'music') { this.music.src = this.urls[key]; this.music.loop = true; continue; }
        const video = await this.open(key);
        video.onseeked = video.onloadeddata = () => this.onFrame();
        this.videos[key] = video;
        this.durations[key] = video.duration;
      } catch { delete this.buffers[key]; }
    }
  },

  /* js/gomulu/medya-*.js (gömülü medya): çift tıklamayla açınca da ses ve video okunabilsin */
  async loadPrepared() {
    const files = [];
    for (const { name, type, data } of window.MEDYA || []) {
      files.push({ name, blob: await (await fetch(`data:${type};base64,${data}`)).blob() });
    }
    window.MEDYA = null;
    await this.load(files);
  },

  open(key) {
    return new Promise((ok, fail) => {
      const video = document.createElement('video');
      video.preload = 'auto';
      video.onloadeddata = () => ok(video);
      video.onerror = fail;
      video.src = this.urls[key];
    });
  },

  missing() {
    return Object.keys(this.FILES).filter(k => !this.buffers[k]).map(k => this.FILES[k]);
  },

  /* Önizleme: görüntü ve sesi zaman çubuğuna eşitler */
  sync(project, t, playing) {
    const intro = Timeline.intro(project);
    const follow = (el, at, run) => {
      if (Math.abs(el.currentTime - at) > (run ? 0.3 : 0.03)) el.currentTime = at;
      if (!run) el.pause();
      else if (el.paused) el.play().catch(() => {});
    };
    for (const [language, video] of Object.entries(this.videos)) {
      if (language !== project.language) video.pause();
      else if (t < intro + project.fade) follow(video, Math.min(t, intro - 0.04), playing && t < intro);
      else video.pause();
    }
    if (!this.buffers.music) return;
    const local = t - intro, total = Timeline.total(project);
    if (local < 0 || !playing) return this.music.pause();
    this.music.volume = Math.min(1, Math.max(0, (total - t) / this.FADE_OUT));
    follow(this.music, local % this.music.duration || 0, true);
  },

  /* MP4 için ses: jenerik sesi, ardından müzik */
  async mix(project) {
    const total = Timeline.total(project), intro = Timeline.intro(project);
    const context = new OfflineAudioContext(2, Math.ceil(total * this.RATE), this.RATE);
    const source = (buffer, to) => {
      const node = context.createBufferSource();
      node.buffer = buffer;
      node.connect(to);
      return node;
    };
    source(this.buffers[project.language], context.destination).start(0);
    if (total > intro) {
      const gain = context.createGain();
      const from = Math.max(intro, total - this.FADE_OUT);
      gain.gain.setValueAtTime(1, from);
      gain.gain.linearRampToValueAtTime(0, total);
      gain.connect(context.destination);
      const music = source(this.buffers.music, gain);
      music.loop = true;
      music.start(intro);
    }
    return context.startRendering();
  }
};
