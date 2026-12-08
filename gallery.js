const reader = document.querySelector('.design-reader');
const designs = {
  frames: 'Stored frames are retrieved as visual memory for the next video segment.',
  encoder: 'A separate encoder compresses generated frames into compact memory for the generator.',
  janusworld: 'The generator writes compact memory and reads it to generate later frames.'
};
reader.hidden = false;
for (const button of reader.querySelectorAll('button')) {
  button.addEventListener('click', () => {
    const design = button.dataset.design;
    const panel = reader.querySelector('img');
    panel.src = 'assets/images/design-' + design + '.webp';
    panel.alt = designs[design];
    for (const choice of reader.querySelectorAll('button')) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
  });
}

const demo = document.querySelector('#demo');

function setupPlaybackSpeed(container) {
  const control = container.querySelector('[data-playback-speed]');

  function applySpeed() {
    const speed = Number(control.value);
    for (const video of container.querySelectorAll('video')) {
      video.defaultPlaybackRate = speed;
      video.playbackRate = speed;
    }
  }

  control.addEventListener('change', applySpeed);
  control.closest('label').hidden = false;
  return applySpeed;
}

setupPlaybackSpeed(demo.closest('.film'))();

function ordinaryClick(event) {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

function addPlayButton(video) {
  const preview = document.createElement('div');
  preview.className = 'video-preview';
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'preview-play';
  play.setAttribute('aria-label', 'Play ' + video.getAttribute('aria-label'));
  play.innerHTML = '<i class="play-icon" aria-hidden="true"></i>';
  video.replaceWith(preview);
  preview.append(video, play);

  play.addEventListener('click', () => {
    video.play().then(() => video.focus({preventScroll: true})).catch(() => {});
  });
  video.addEventListener('play', () => { play.hidden = true; });
  video.addEventListener('pause', () => { play.hidden = false; });
  video.addEventListener('ended', () => { play.hidden = false; });
}

for (const group of document.querySelectorAll('.scene-group')) {
  const strip = group.querySelector('.scene-strip');
  const scenes = [...strip.querySelectorAll('[data-compare]')];
  const controls = group.querySelector('.scene-scroll');
  const [left, right] = controls.querySelectorAll('button');
  const panel = group.querySelector('.comparison-panel');
  const title = panel.querySelector('.selected-scene');
  const models = panel.querySelector('.models');
  const applySpeed = setupPlaybackSpeed(panel);
  let selected;

  function selectScene(scene) {
    if (scene === selected) return;
    selected?.removeAttribute('aria-current');
    selected = scene;
    scene.setAttribute('aria-current', 'true');
    title.textContent = scene.querySelector('.scene-label').textContent;
    for (const video of models.querySelectorAll('video')) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    const template = document.getElementById(scene.dataset.compare);
    const content = template.content.cloneNode(true);
    for (const video of content.querySelectorAll('video')) addPlayButton(video);
    models.replaceChildren(content);
    applySpeed();
  }

  function revealScene(scene) {
    const rail = strip.getBoundingClientRect();
    const card = scene.getBoundingClientRect();
    if (card.left < rail.left) strip.scrollBy({left: card.left - rail.left});
    if (card.right > rail.right) strip.scrollBy({left: card.right - rail.right});
  }

  function updateScrollButtons() {
    left.disabled = strip.scrollLeft < 2;
    right.disabled = strip.scrollWidth - strip.clientWidth - strip.scrollLeft < 2;
  }

  for (const arrow of [left, right]) {
    arrow.addEventListener('click', () => {
      strip.scrollBy({left: Number(arrow.dataset.scroll) * strip.clientWidth * 0.82});
    });
  }
  strip.addEventListener('scroll', updateScrollButtons, {passive: true});
  new ResizeObserver(updateScrollButtons).observe(strip);

  for (const scene of scenes) {
    scene.addEventListener('click', event => {
      if (!ordinaryClick(event)) return;
      event.preventDefault();
      selectScene(scene);
      revealScene(scene);
    });
  }

  strip.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const current = scenes.indexOf(event.target);
    const next = scenes[current + (event.key === 'ArrowLeft' ? -1 : 1)];
    if (current < 0 || !next) return;
    event.preventDefault();
    next.focus({preventScroll: true});
    selectScene(next);
    revealScene(next);
  });

  panel.addEventListener('play', () => demo.pause(), true);
  panel.querySelector('[data-play-views]').addEventListener('click', () => {
    applySpeed();
    for (const video of models.querySelectorAll('video')) {
      video.currentTime = 0;
      video.play().catch(() => {});
    }
  });
  panel.querySelector('[data-pause-views]').addEventListener('click', () => {
    for (const video of models.querySelectorAll('video')) video.pause();
  });

  selectScene(scenes[0]);
  panel.hidden = false;
  controls.hidden = false;
  updateScrollButtons();
}
