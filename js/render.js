/* 1920x1080 MP4 render: kare kare kodlanır, bilgisayar yavaş olsa da kare atlanmaz */
'use strict';

const Renderer = {
  cancelled: false,

  async pickCodec(width, height, fps) {
    const options = [
      { codec: 'avc1.64002a', mux: 'avc' },
      { codec: 'avc1.4d002a', mux: 'avc' },
      { codec: 'avc1.42002a', mux: 'avc' },
      { codec: 'vp09.00.41.08', mux: 'vp9' }
    ];
    for (const o of options) {
      const config = { codec: o.codec, width, height, framerate: fps, bitrate: 12_000_000 };
      if ((await VideoEncoder.isConfigSupported(config)).supported) return { config, mux: o.mux };
    }
    throw new Error('Bu tarayıcı video kodlayamıyor. Güncel Chrome veya Edge kullanın.');
  },

  async pickAudio() {
    for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
      const config = { codec, sampleRate: Media.RATE, numberOfChannels: 2, bitrate: 192_000 };
      if ((await AudioEncoder.isConfigSupported(config)).supported) return { config, mux };
    }
    throw new Error('Bu tarayıcı ses kodlayamıyor. Güncel Chrome veya Edge kullanın.');
  },

  async encodeAudio(buffer, config, muxer) {
    let failure = null;
    const encoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: e => { failure = e; }
    });
    encoder.configure(config);
    const size = Media.RATE;                               // 1 saniyelik parçalar
    for (let at = 0; at < buffer.length && !failure; at += size) {
      const count = Math.min(size, buffer.length - at);
      const data = new Float32Array(count * 2);
      for (let c = 0; c < 2; c++) data.set(buffer.getChannelData(c).subarray(at, at + count), c * count);
      const block = new AudioData({ format: 'f32-planar', sampleRate: Media.RATE, numberOfFrames: count,
                                    numberOfChannels: 2, timestamp: Math.round(at * 1e6 / Media.RATE), data });
      encoder.encode(block);
      block.close();
    }
    if (!failure) await encoder.flush();
    if (failure) throw failure;
    encoder.close();
  },

  /* Jenerik videosunu istenen ana getirir */
  seek(video, at) {
    return new Promise((ok, fail) => {
      video.onseeked = ok;
      video.onerror = fail;
      video.currentTime = at;
    });
  },

  async render(project, onProgress) {
    if (!window.VideoEncoder) throw new Error('MP4 için güncel Chrome veya Edge gerekli.');
    const width = 1920, height = 1080, fps = project.fps;
    if (Media.missing().length) throw new Error('assets klasöründe eksik dosya: ' + Media.missing().join(', '));
    const sound = await this.pickAudio();
    const intro = Timeline.intro(project);
    const video = await Media.open(project.language);
    const frames = Math.round(Timeline.total(project) * fps);
    if (!frames) throw new Error('Videoya dahil edilmiş kanvas yok.');
    const { config, mux } = await this.pickCodec(width, height, fps);
    const muxer = new Mp4Muxer.Muxer({
      target: new Mp4Muxer.ArrayBufferTarget(),
      video: { codec: mux, width, height, frameRate: fps },
      audio: { codec: sound.mux, sampleRate: Media.RATE, numberOfChannels: 2 },
      fastStart: 'in-memory'
    });
    let failure = null;
    const encoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: e => { failure = e; }
    });
    encoder.configure(config);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: false });

    try {
      for (let i = 0; i < frames; i++) {
        if (failure) throw failure;
        if (this.cancelled) return null;
        const t = i / fps;
        if (t < intro + project.fade) await this.seek(video, Math.min(t, intro - 0.04));
        Timeline.draw(ctx, project, t, video);
        const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
        encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
        frame.close();
        while (encoder.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 4));
        if (i % 10 === 0) { onProgress(i / frames); await new Promise(r => setTimeout(r)); }
      }
      await encoder.flush();
      if (failure) throw failure;
      await this.encodeAudio(await Media.mix(project), sound.config, muxer);
      muxer.finalize();
      onProgress(1);
      return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), codec: mux, audio: sound.mux };
    } finally {
      if (encoder.state !== 'closed') encoder.close();
    }
  }
};
