const scenes = {
  MIND: [
    ['data-61_clips_10-end', 'Village revisit'],
    ['data-29_clips_04-18', 'Wooden hall'],
    ['data-46_clips_01-17', 'Lamp-lit study'],
    ['data-26_clips_01-16', 'Carved stone entrance'],
    ['data-33_clips_01-07', 'Tiled bathroom'],
    ['data-35_clips_02-15', 'Neon corridor'],
    ['data-36_clips_01-04', 'Equipment room'],
    ['data-54_clips_22-31', 'Metal corridor']
  ],
  MBench: [
    ['sample_006_e16ee49b', 'Canal-side houses'],
    ['sample_010_0371f78e', 'Coastal path'],
    ['sample_033_325d87a2', 'Mountain village street'],
    ['sample_053_870be085', 'Flower-covered inn'],
    ['sample_153_eae374ab', 'Carved wooden building'],
    ['sample_227_b06971d6', 'Suburban courtyard'],
    ['sample_302_51c82a18', 'Village stream'],
    ['sample_310_f016fe58', 'Stone tower']
  ]
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

function addComparison(parent, benchmark, id, name) {
  const methods = benchmark === 'MIND'
    ? [['Ours', 'JanusWorld'], ['GT', 'Ground truth']]
    : [['ours', 'JanusWorld']];
  methods.push(['HY-WorldPlay', 'HY-WorldPlay'], ['LingBot-World-v2', 'LingBot-World v2']);

  const row = document.createElement('article');
  row.className = 'comparison';
  row.style.setProperty('--columns', methods.length);
  row.innerHTML = `
    <h3>${name}</h3>
    <div class="track-scroll"><div class="tracks"></div></div>
    <div class="transport">
      <button type="button">Play</button>
      <input type="range" min="0" max="0" step=".05" value="0" disabled aria-label="Seek ${name}">
      <output>0:00</output>
    </div>`;
  const grid = row.querySelector('.tracks');
  const play = row.querySelector('button');
  const seek = row.querySelector('input');
  const clock = row.querySelector('output');
  const videos = methods.map(([file, label]) => {
    const figure = document.createElement('figure');
    const base = 'assets/videos/' + benchmark + '/' + id + '/' + file;
    figure.innerHTML = `<figcaption><a href="${base}.mp4" aria-label="Open ${label} video for ${name}">${label}</a></figcaption>
      <video muted playsinline preload="none" aria-label="${name}, ${label}" poster="${base}.jpg" src="${base}.mp4"></video>`;
    grid.append(figure);
    return figure.querySelector('video');
  });
  parent.append(row);

  const lead = videos[0];
  let playing = false;
  let manualPause = false;
  let attempt = 0;

  function setPlaying(value) {
    playing = value;
    play.textContent = value ? 'Pause' : 'Play';
    play.setAttribute('aria-label', play.textContent + ' ' + name);
  }
  function pause() {
    attempt++;
    videos.forEach(v => v.pause());
    setPlaying(false);
  }
  function seekAll(time) {
    videos.forEach(v => {
      if (Number.isFinite(v.duration)) v.currentTime = Math.min(time, v.duration);
    });
  }
  async function start() {
    if (playing) return;
    const current = ++attempt;
    if (lead.ended) seekAll(0);
    setPlaying(true);
    try {
      await Promise.all(videos.filter(v => !v.ended).map(v => v.play()));
    } catch {
      if (attempt === current) pause();
    }
  }
  play.addEventListener('click', () => {
    manualPause = playing;
    if (playing) pause();
    else start();
  });
  seek.addEventListener('input', () => seekAll(Number(seek.value)));
  lead.addEventListener('loadedmetadata', () => {
    seek.max = lead.duration;
    seek.disabled = false;
    clock.value = '0:00 / ' + formatTime(lead.duration);
  });
  lead.addEventListener('timeupdate', () => {
    if (!Number.isFinite(lead.duration)) return;
    seek.value = lead.currentTime;
    clock.value = formatTime(lead.currentTime) + ' / ' + formatTime(lead.duration);
    if (!playing || lead.seeking) return;
    for (const v of videos.slice(1)) {
      if (v.readyState >= 2 && !v.seeking && !v.ended && Math.abs(v.currentTime - lead.currentTime) > .18) {
        v.currentTime = Math.min(lead.currentTime, v.duration);
      }
    }
  });
  lead.addEventListener('ended', () => {
    if (!playing) return;
    pause();
    seekAll(0);
    start();
  });
  setPlaying(false);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) pause();
    else if (!reducedMotion.matches && !manualPause) start();
  }, { threshold: .35 }).observe(row);
}

for (const benchmark of ['MBench', 'MIND']) {
  const rows = document.querySelector('#' + benchmark.toLowerCase() + '-rows');
  for (const [id, name] of scenes[benchmark]) addComparison(rows, benchmark, id, name);
}
