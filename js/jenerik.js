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
        if (key === 'music') { this.music.src = this.urls[key]; continue; }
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

  /* Müziği baştan başlatmadan verilen süreye uydurur: gerekirse orta bölüm
     yumuşak geçişle tekrarlanır, parça kendi kapanışıyla biter. */
  fit(length) {
    const src = this.buffers.music, rate = src.sampleRate;
    const size = Math.ceil(length * rate);
    if (this.fitted?.length === size) return this.fitted;
    let end = src.length;                         // dosya sonundaki sessizliği at
    const first = src.getChannelData(0);
    while (end > 1 && Math.abs(first[end - 1]) < 0.01) end--;
    const fade = 4 * rate, tail = 12 * rate, loopFrom = 20 * rate, loopTo = end - tail;
    const out = new AudioBuffer({ numberOfChannels: src.numberOfChannels, length: size, sampleRate: rate });
    for (let c = 0; c < src.numberOfChannels; c++) {
      const from = src.getChannelData(c), to = out.getChannelData(c);
      /* from[a..b] parçasını at konumuna, öncekiyle çapraz geçirerek yazar */
      const put = (at, a, b, soft) => {
        for (let i = 0; i < b - a && at + i < size; i++) {
          const x = soft && i < soft ? i / soft * Math.PI / 2 : null;
          to[at + i] = x === null ? from[a + i] : to[at + i] * Math.cos(x) + from[a + i] * Math.sin(x);
        }
      };
      if (size <= tail + fade || loopTo <= loopFrom + 2 * fade) { put(0, 0, end, 0); continue; }
      const join = size - tail;                   // kapanışın başladığı yer
      put(0, 0, loopTo, 0);
      for (let at = loopTo; at < join + fade; at += loopTo - loopFrom - fade) {
        put(at - fade, loopFrom, loopTo, fade);
      }
      put(join, end - tail, end, fade);
    }
    return this.fitted = out;
  },

  /* Önizleme için WAV */
  wav(buffer) {
    const channels = buffer.numberOfChannels, bytes = buffer.length * channels * 2;
    const view = new DataView(new ArrayBuffer(44 + bytes));
    const text = (at, t) => [...t].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
    text(0, 'RIFF'); view.setUint32(4, 36 + bytes, true); text(8, 'WAVEfmt ');
    [[16, 16, 4], [20, 1, 2], [22, channels, 2], [24, buffer.sampleRate, 4],
      [28, buffer.sampleRate * channels * 2, 4], [32, channels * 2, 2], [34, 16, 2], [40, bytes, 4]]
      .forEach(([at, v, n]) => n === 4 ? view.setUint32(at, v, true) : view.setUint16(at, v, true));
    text(36, 'data');
    for (let c = 0; c < channels; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < data.length; i++) {
        view.setInt16(44 + (i * channels + c) * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
      }
    }
    return new Blob([view], { type: 'audio/wav' });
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
    const fitted = this.fit(total - intro);
    if (this.playingFit !== fitted) {
      URL.revokeObjectURL(this.fitUrl);
      this.music.src = this.fitUrl = URL.createObjectURL(this.wav(fitted));
      this.playingFit = fitted;
    }
    this.music.volume = Math.min(1, Math.max(0, (total - t) / this.FADE_OUT));
    follow(this.music, Math.min(local, total - intro - 0.05), true);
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
      const music = source(this.fit(total - intro), gain);
      music.start(intro);
    }
    return context.startRendering();
  }
};
