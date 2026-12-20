// ---------------------------------------------------------------------------
// bfcache guard — iOS restores pages from the back-forward cache with stale
// MindAR/WebGL state, causing a frozen screen. Force a clean reload instead.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) window.location.reload();
});

// ---------------------------------------------------------------------------
// i18n
// ---------------------------------------------------------------------------
function applyTranslations() {
  for (const [id, label] of [['back-btn', t.back], ['sticks-toggle', t.sticks]]) {
    const button = document.getElementById(id);
    button.title = label;
    button.setAttribute('aria-label', label);
  }
  document.getElementById('sound').setAttribute('aria-label', t.mute);
  document.getElementById('expand').setAttribute('aria-label', t.expand);
  const exit = document.getElementById('exit-btn');
  exit.title = t.ticket.exit;
  exit.setAttribute('aria-label', t.ticket.exit);
  document.querySelector('#lenses select').setAttribute('aria-label', t.lens);
  document.querySelector('#lenses [role="group"]').setAttribute('aria-label', t.zoom);
  document.getElementById('scan-target-img').alt = t.scanInstruction;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (t[key]) el.textContent = t[key];
  });
}

async function setZoom(track, value) {
  const range = track.getCapabilities?.()?.zoom;
  if (!range || value < range.min || value > range.max) return false;
  const matches = () => Math.abs(track.getSettings().zoom - value) < 0.01;
  if (!matches()) {
    await track.applyConstraints({ ...track.getConstraints(), advanced: [{ zoom: value }] });
  }
  if (!matches()) await new Promise(resolve => setTimeout(resolve, 120));
  return matches();
}

// Use the same capture preferences on every lens. Do not feed portrait
// display dimensions back into Android's sensor resolution constraints.
function captureOptions(deviceId) {
  const video = {
    facingMode: { ideal: 'environment' },
    width: { ideal: 640 }, height: { ideal: 480 },
    frameRate: { ideal: 24 }, resizeMode: { ideal: 'none' },
  };
  if (deviceId) video.deviceId = { exact: deviceId };
  return { audio: false, video };
}

// Reflect the live edges into the unused space. Blur at thumbnail resolution
// so a tall phone never has to filter a full-screen video on every frame.
function createWideBackdrop(video) {
  const canvas = document.getElementById('wide-backdrop');
  const ctx = canvas.getContext('2d', { alpha: false });
  const sample = document.createElement('canvas');
  sample.width = sample.height = 16;
  const small = sample.getContext('2d', { alpha: false });
  const tiles = document.createElement('canvas');
  tiles.width = canvas.width + 12;
  tiles.height = canvas.height + 12;
  const tile = tiles.getContext('2d', { alpha: false });
  const frame = video.parentElement;
  let timer;

  function paint() {
    if (document.hidden || video.readyState < 2 || !video.videoWidth) return;
    const w = canvas.width * frame.clientWidth / canvas.clientWidth;
    const h = canvas.height * frame.clientHeight / canvas.clientHeight;
    if (!w || !h || !Number.isFinite(w + h)) return;
    small.drawImage(video, 0, 0, 16, 16);
    tile.save();
    tile.translate(tiles.width / 2, tiles.height / 2);
    const dx = Math.ceil(tiles.width / w / 2);
    const dy = Math.ceil(tiles.height / h / 2);
    for (let x = -dx; x <= dx; x++) {
      for (let y = -dy; y <= dy; y++) {
        tile.save();
        tile.translate(x * w, y * h);
        tile.scale(x % 2 ? -1 : 1, y % 2 ? -1 : 1);
        tile.drawImage(sample, -w / 2, -h / 2, w + 1, h + 1);
        tile.restore();
      }
    }
    tile.restore();
    // Blur the joined image once. The extra border keeps the edges bright.
    ctx.filter = 'blur(2px)';
    ctx.drawImage(tiles, -6, -6);
  }

  function toggle(wide) {
    canvas.hidden = !wide;
    clearInterval(timer);
    if (wide) {
      paint();
      timer = setInterval(paint, 250);
    }
  }
  window.addEventListener('pagehide', () => toggle(false), { once: true });
  return toggle;
}

// Some phones expose 0.6× as a zoom step, others as a separate rear camera.
const wideKey = 'mayday-wide-camera';

function isWideCandidate(device) {
  return !/telephoto|tele\b|macro|depth|infrared|长焦|長焦|微距|景深/i.test(device.label);
}

function rememberWide(device) {
  try {
    localStorage.setItem(wideKey, device.deviceId);
    localStorage.setItem(wideKey + '-label', device.label);
  } catch {}
}

async function preferredCamera(video) {
  const stream = video.srcObject;
  const track = stream.getVideoTracks()[0];
  const main = track.getSettings().deviceId;
  const result = { stream, main, active: 1, rear: [] };
  if (await setZoom(track, 0.6).catch(() => false)) {
    result.active = 0.6;
    return result;
  }
  await setZoom(track, 1).catch(() => false);
  if (!main || !navigator.mediaDevices.enumerateDevices) return result;
  const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
  const ultra = /ultra[ -]?wide|0[.,]6\s*[x×]|超广角|超廣角/i;
  let saved, savedLabel;
  try {
    saved = localStorage.getItem(wideKey);
    savedLabel = localStorage.getItem(wideKey + '-label');
  } catch {}
  for (const device of devices) {
    if (device.kind !== 'videoinput' || !device.deviceId || device.deviceId === main) continue;
    if (/front|selfie|facetime|前置/i.test(device.label)) continue;
    if (ultra.test(device.label)) result.alternate = device.deviceId;
    else if (/rear|back|environment|后置|後置/i.test(device.label)) result.rear.push(device);
  }
  // IDs can change between browser sessions. Prefer the user's selection,
  // then an explicit ultrawide name, then other plausible rear lenses.
  const previous = result.rear.find(d => d.deviceId === saved)
    || result.rear.find(d => d.label === savedLabel);
  const candidate = result.rear.find(isWideCandidate);
  const ids = new Set([previous?.deviceId, result.alternate, candidate?.deviceId].filter(Boolean));
  if (!ids.size) return result;

  track.stop();
  for (const id of ids) {
    let next;
    try {
      next = await navigator.mediaDevices.getUserMedia(captureOptions(id));
      const settings = next.getVideoTracks()[0].getSettings();
      if (settings.facingMode === 'user' || (settings.deviceId && settings.deviceId !== id)) {
        throw new Error('Requested rear camera unavailable');
      }
      video.srcObject = next;
      await video.play();
      result.stream = next;
      result.alternate = id;
      result.manualLens = result.rear.some(d => d.deviceId === id);
      result.active = 0.6;
      return result;
    } catch {
      next?.getTracks().forEach(t => t.stop());
    }
  }
  result.stream = await navigator.mediaDevices.getUserMedia(captureOptions(main));
  video.srcObject = result.stream;
  try {
    await video.play();
  } catch (error) {
    result.stream.getTracks().forEach(t => t.stop());
    throw error;
  }
  return result;
}

function installLensControls(system) {
  const video = system.video;
  const backdrop = createWideBackdrop(video);
  const panel = document.getElementById('lenses');
  const note = panel.querySelector('output');
  const buttons = [...panel.querySelectorAll('button')];
  const picker = panel.querySelector('select');
  const track = () => video.srcObject.getVideoTracks()[0];
  const { main, rear } = system.lenses;
  let { alternate, manualLens = false, active } = system.lenses;
  // Android's camera numbers are identifiers, not focal lengths. The first
  // generic rear option is the user's Wide preset. Preserve explicit ratios.
  const wideIndex = rear.findIndex(isWideCandidate);
  rear.forEach((device, index) => {
    const ratio = device.label.match(/\b(\d+(?:[.,]\d+)?)\s*[x×](?![a-z0-9])/i);
    const label = ratio ? ratio[1] + '×' : index === wideIndex
      ? t.wide + ' 0.6×' : t.lens + ' ' + (index + 1);
    picker.add(new Option(label, device.deviceId));
  });
  let busy = false;
  let timer;

  function message(text) {
    clearTimeout(timer);
    note.textContent = text;
    if (text) timer = setTimeout(() => { note.textContent = ''; }, 4500);
  }

  function display() {
    buttons.forEach(button => {
      button.disabled = busy;
      button.setAttribute('aria-pressed', Number(button.value) === active);
    });
    picker.disabled = busy;
    if (!busy) backdrop(active === 0.6);
  }

  // Android may allow just one active camera. Release it only on a deliberate
  // lens change, and restore it if opening the selected camera fails.
  async function changeCamera(id) {
    const previous = track().getSettings().deviceId;
    if (previous === id) return;
    const open = async deviceId => {
      const stream = await navigator.mediaDevices.getUserMedia(captureOptions(deviceId));
      try {
        if (stream.getVideoTracks()[0].getSettings().facingMode === 'user') {
          throw new Error('Rear camera required');
        }
        video.srcObject = stream;
        await video.play();
      } catch (error) {
        stream.getTracks().forEach(t => t.stop());
        throw error;
      }
    };
    system.pause();
    system.anchorEntities.forEach(({ el }) => el.updateWorldMatrix(null));
    track().stop();
    try {
      await open(id);
    } catch (error) {
      await open(previous);
      throw error;
    } finally {
      if (track().readyState === 'live') {
        video.dispatchEvent(new Event('resize'));
        system._resize();
        system.controller.processVideo(video);
      }
    }
  }

  async function choose(value, selected) {
    if (busy) return;
    busy = true;
    picker.hidden = true;
    display();
    message('');
    try {
      if (selected) {
        await changeCamera(selected);
        alternate = selected;
        manualLens = true;
        rememberWide(rear.find(device => device.deviceId === selected));
      } else if (value === 1) {
        if (main) await changeCamera(main);
        await setZoom(track(), 1);
      } else if (manualLens && active === 0.6) {
        // Tap the selected wide setting again to try another rear lens.
        picker.value = alternate;
        picker.hidden = false;
        message(t.tryLens);
        return;
      } else if (active === 0.6 && alternate && track().getSettings().deviceId === alternate) {
        return;
      } else if (!await setZoom(track(), 0.6).catch(() => false)) {
        if (alternate) {
          await changeCamera(alternate);
          active = value;
          return;
        }
        if (picker.options.length > 1) {
          picker.value = '';
          picker.hidden = false;
          message(t.tryLens);
        } else message(t.noWide);
        return;
      }
      active = value;
    } catch (error) {
      message(track().readyState === 'live' ? t.failed : t.restart);
    } finally {
      busy = false;
      display();
    }
  }

  buttons.forEach(button => button.onclick = () => choose(Number(button.value)));
  picker.onchange = () => { if (picker.value) choose(0.6, picker.value); };
  display();
  panel.hidden = false;
}

async function startWideCamera() {
  const video = this.video = document.createElement('video');
  video.autoplay = video.muted = video.playsInline = true;
  video.style.cssText = 'position:absolute;top:0;left:0;z-index:-2';
  this.container.appendChild(video);
  let stream;
  try {
    // Request permission inside the tap. Some Android devices expose zoom and
    // camera labels only once the first frames are available.
    stream = await navigator.mediaDevices.getUserMedia(captureOptions());
    video.srcObject = stream;
    await video.play();
    this.lenses = await preferredCamera(video);
    stream = this.lenses.stream;
    video.width = video.videoWidth;
    video.height = video.videoHeight;
    this._startAR();
  } catch (error) {
    stream?.getTracks().forEach(track => track.stop());
    this.el.emit('arError', { error: 'VIDEO_FAIL', cause: error.name });
  }
}

// ---------------------------------------------------------------------------
// Onboarding flow (plain DOM — no A-Frame scene access here)
// ---------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  applyTranslations();
  document.addEventListener('mayday-language', applyTranslations);

  const sceneEl = document.querySelector('a-scene');
  const onboardingEl = document.getElementById('onboarding');
  const messageEl = document.getElementById('onboarding-message');
  const statusEl = document.getElementById('onboarding-status');
  const startBtn = document.getElementById('start-btn');
  const hintEl = document.getElementById('hint');
  const scanningOverlayEl = document.getElementById('scanning-overlay');

  let started = false;
  let foundOnce = false;

  const back = document.getElementById('back-btn');
  back.addEventListener('click', () => {
    back.disabled = true;
    document.querySelectorAll('#carousel video').forEach(clip => {
      clip.muted = true;
      clip.pause();
    });
    const system = sceneEl.systems['mindar-image-system'];
    try {
      system.stop();
    } finally {
      // Also release a stream if tracking stopped mid lens switch.
      system.video?.srcObject?.getTracks().forEach(track => track.stop());
      // A new document clears MindAR's per-start window listeners and workers.
      window.location.reload();
    }
  });

  document.getElementById('exit-btn').addEventListener('click', () => {
    // window.close() only works if the tab was opened by script (e.g. QR scan
    // on iOS opens a new tab), so try it first and fall back to a blank page.
    window.close();
    setTimeout(() => { window.location.href = 'about:blank'; }, 300);
  });

  function setStatus(text) {
    statusEl.hidden = !text;
    statusEl.textContent = text || '';
  }

  function showPermissionError() {
    messageEl.dataset.i18n = 'permissionDenied';
    messageEl.textContent = t.permissionDenied;
    setStatus('');
    startBtn.dataset.i18n = 'retry';
    startBtn.textContent = t.retry;
    startBtn.disabled = false;
    started = false;
    document.getElementById('language-picker').disabled = false;
    document.getElementById('open-booth').disabled = false;
  }

  function hideOnboarding() {
    if (foundOnce) return;
    foundOnce = true;
    onboardingEl.classList.add('hidden');
  }

  // Guard: getUserMedia unavailable in WKWebView, non-HTTPS, or old browsers.
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    messageEl.dataset.i18n = 'unsupported';
    messageEl.textContent = t.unsupported;
    startBtn.style.display = 'none';
    return;
  }

  // Enable the button once a tap can request the camera synchronously.
  function enableScanner() {
    delete statusEl.dataset.i18n;
    startBtn.disabled = false;
    setStatus('');
  }
  if (sceneEl.hasLoaded) enableScanner();
  else {
    statusEl.dataset.i18n = 'scanning';
    setStatus(t.scanning);
    sceneEl.addEventListener('loaded', enableScanner, { once: true });
  }

  let loadTimeout;
  sceneEl.addEventListener('arReady', () => {
    clearTimeout(loadTimeout);
    setStatus('');
    onboardingEl.classList.add('hidden');
    scanningOverlayEl.hidden = false;
    installLensControls(sceneEl.systems['mindar-image-system']);
  });

  sceneEl.addEventListener('arError', () => {
    clearTimeout(loadTimeout);
    const camera = sceneEl.systems['mindar-image-system']?.video;
    if (camera) {
      camera.srcObject?.getTracks().forEach(t => t.stop());
      camera.remove();
    }
    showPermissionError();
  });

  startBtn.addEventListener('click', () => {
    if (started) return;
    started = true;
    document.getElementById('language-picker').disabled = true;
    document.getElementById('open-booth').disabled = true;
    startBtn.disabled = true;
    messageEl.textContent = t.scanClips;
    setStatus('📷 ' + t.startCamera);

    // MindAR 1.2.5 requests the camera inside start(). Keep it first on tap.
    const mindSystem = sceneEl.systems['mindar-image-system'];
    try {
      mindSystem._startVideo = startWideCamera;
      mindSystem.start();
    } catch (error) {
      console.error('AR startup failed', error);
      setStatus(t.arError);
      startBtn.dataset.i18n = 'retry';
      startBtn.textContent = t.retry;
      startBtn.disabled = false;
      startBtn.onclick = () => window.location.reload();
      return;
    }

    // Set the frame before MindAR reads its parent's size in loadedmetadata.
    // Resizing the feed alone would move the AR overlay away from the photo.
    const camera = mindSystem.video;
    const frame = sceneEl.parentElement;
    let ratio = 0;
    function fitCamera() {
      if (!camera.videoWidth || !camera.videoHeight) return;
      // MindAR's input loader checks width/height to detect a quarter turn.
      const next = camera.videoWidth / camera.videoHeight;
      const controller = mindSystem.controller;
      if (controller) {
        const rotated = (controller.inputWidth > controller.inputHeight) !== (next > 1);
        camera.width = rotated ? controller.inputHeight : controller.inputWidth;
        camera.height = rotated ? controller.inputWidth : controller.inputHeight;
      }
      if (ratio === next) return;
      const changed = ratio !== 0;
      ratio = next;
      frame.style.setProperty('--camera-ratio', String(ratio));
      sceneEl.resize();
      if (changed && mindSystem.controller) mindSystem._resize();
    }
    camera.addEventListener('loadedmetadata', fitCamera, { once: true, capture: true });
    camera.addEventListener('resize', fitCamera);

    // Time only scanner initialization, never the user's permission decision.
    camera.addEventListener('loadedmetadata', () => {
      setStatus('⏳ ' + t.loading);
      loadTimeout = setTimeout(() => {
        setStatus(t.slow);
      }, 25000);
    }, { once: true });

    // Prime just the first clip in the gesture, after requesting the camera.
    const first = document.getElementById('video1');
    if (!first.src) first.src = first.dataset.src;
    first.play()?.catch(() => {});
    first.pause();
  });

  document.addEventListener('ar-target-found', () => {
    hideOnboarding();
    scanningOverlayEl.hidden = true;
    hintEl.classList.remove('fade-out');
    hintEl.hidden = true;
  });

  document.addEventListener('ar-target-lost', () => {
    if (!foundOnce) return;
    hintEl.hidden = false;
    // allow the element to be in the DOM before transitioning opacity in
    requestAnimationFrame(() => hintEl.classList.remove('fade-out'));
  });
});

// Let MindAR track the photo, but let the browser composite the videos directly.
// Only the anchor's projected position and distance drive the upright carousel.
AFRAME.registerComponent('video-carousel', {
  init() {
    this.stage = document.getElementById('carousel');
    this.videos = [...this.stage.querySelectorAll('video')];
    this.frame = this.el.sceneEl.parentElement;
    this.tracker = this.el.sceneEl.systems['mindar-image-system'];
    this.active = 0;
    this.bar = document.getElementById('playbar');
    this.bar.querySelector('.progress').replaceChildren(...this.videos.map(() => document.createElement('i')));
    const sound = document.getElementById('sound');
    const expand = document.getElementById('expand');
    this.refreshSound = () => {
      const muted = this.videos[this.active].muted;
      sound.classList.toggle('muted', muted);
      sound.setAttribute('aria-label', muted ? t.unmute : t.mute);
    };
    this.videos.forEach(v => v.addEventListener('volumechange', this.refreshSound));
    sound.onclick = () => {
      const video = this.videos[this.active];
      this.quiet = !video.muted;
      video.muted = this.quiet;
      video.play().catch(() => {});
      this.refreshSound();
    };
    this.setExpanded = value => {
      document.body.classList.toggle('expanded', value);
      expand.setAttribute('aria-label', value ? t.collapse : t.expand);
    };
    expand.onclick = () => this.setExpanded(!document.body.classList.contains('expanded'));
    this.setExpanded(false);

    this.found = false;
    this.el.addEventListener('targetFound', () => {
      this.found = true;
      this.x = null;
      document.dispatchEvent(new CustomEvent('ar-target-found'));
      this.showVideo();
    });
    this.el.addEventListener('targetLost', () => {
      this.found = false;
      this.stage.hidden = true;
      this.bar.hidden = true;
      this.setExpanded(false);
      this.videos.forEach(v => v.pause());
      document.dispatchEvent(new CustomEvent('ar-target-lost'));
    });

    this.startSwipe = event => {
      this.touch = this.found && event.touches.length === 1 ? event.touches[0] : null;
    };
    this.endSwipe = event => {
      if (!this.touch || !this.found) return;
      const dx = event.changedTouches[0].clientX - this.touch.clientX;
      const dy = event.changedTouches[0].clientY - this.touch.clientY;
      this.touch = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        const n = this.videos.length;
        this.active = (this.active + (dx < 0 ? 1 : -1) + n) % n;
        this.showVideo();
      }
    };
    this.frame.addEventListener('touchstart', this.startSwipe, { passive: true });
    this.frame.addEventListener('touchend', this.endSwipe);
    this.stage.onclick = () => {
      const video = this.videos[this.active];
      this.quiet = false;
      video.muted = false;
      video.play().catch(() => {});
    };
  },

  remove() {
    this.frame.removeEventListener('touchstart', this.startSwipe);
    this.frame.removeEventListener('touchend', this.endSwipe);
    this.stage.onclick = null;
    this.videos.forEach(v => v.removeEventListener('volumechange', this.refreshSound));
  },

  showVideo() {
    const active = this.videos[this.active];
    this.videos.forEach((video, i) => {
      const count = this.videos.length;
      const distance = (i - this.active + count) % count;
      const offset = distance > count / 2 ? distance - count : distance;
      video.dataset.slot = offset;
      if (video !== active) {
        video.pause();
        video.muted = true;
      }
    });
    if (!active.src) active.src = active.dataset.src;
    active.muted = Boolean(this.quiet);
    this.refreshSound();
    this.bar.hidden = false;
    document.getElementById('clip-number').textContent = [this.active + 1, this.videos.length].map(n => String(n).padStart(2, '0')).join(' / ');
    this.bar.querySelectorAll('.progress i').forEach((dot, i) => dot.classList.toggle('current', i === this.active));
    active.play().catch(error => {
      if (error.name !== 'NotAllowedError' || !this.found || active !== this.videos[this.active]) return;
      active.muted = true;
      active.play().catch(() => {});
    });
    // Defer preview metadata until the main video can actually play.
    const previews = () => {
      if (!this.found || active !== this.videos[this.active]) return;
      for (const video of this.videos) {
        if (Math.abs(Number(video.dataset.slot)) === 1 && !video.src) video.src = video.dataset.src;
      }
    };
    if (active.readyState >= 2) previews();
    else active.addEventListener('loadeddata', previews, { once: true });
  },

  tick(time, delta) {
    if (!this.found) return;
    const { controller, video } = this.tracker;
    const m = this.el.object3D.matrix.elements;
    const depth = -m[14];
    if (!controller || depth <= Math.abs(m[2]) / 2) return;
    const width = this.frame.clientWidth;
    const height = this.frame.clientHeight;

    // MindAR rotates the pose for a quarter-turned feed, but keeps the
    // original projection. Map each focal length to its displayed axis.
    const p = controller.getProjectionMatrix();
    const rotated = video.width === controller.inputHeight && video.height === controller.inputWidth;
    const fx = width * (rotated ? p[5] : p[0]) / 2;
    const fy = height * (rotated ? p[0] : p[5]) / 2;
    const x = width / 2 + fx * m[12] / depth;
    const y = height / 2 - fy * m[13] / depth;

    // The marker is one local unit wide. Project both ends of its centerline
    // so tilting the print changes the measured width without tilting playback.
    const leftDepth = depth + m[2] / 2;
    const rightDepth = depth - m[2] / 2;
    const dx = (m[12] + m[0] / 2) / rightDepth - (m[12] - m[0] / 2) / leftDepth;
    const dy = (m[13] + m[1] / 2) / rightDepth - (m[13] - m[1] / 2) / leftDepth;
    const size = Math.hypot(fx * dx, fy * dy);
    if (!size || !Number.isFinite(size)) return;
    const k = this.x === null ? 1 : 1 - Math.exp(-(delta || 16) / 55);
    this.x = THREE.MathUtils.lerp(this.x || 0, x, k);
    this.y = THREE.MathUtils.lerp(this.y || 0, y, k);
    this.size = THREE.MathUtils.lerp(this.size || 0, size, k);

    // Pull both previews behind the main clip equally near either screen edge.
    const scale = this.size / 180;
    const room = (Math.min(this.x, width - this.x) - 8) / scale;
    const spread = THREE.MathUtils.clamp(Math.floor(room * 0.96 - 52), 24, 151);
    if (spread !== this.spread) {
      this.stage.style.setProperty('--spread', spread + 'px');
      this.spread = spread;
    }
    this.stage.style.transform = 'translate3d(' + this.x + 'px,' + this.y + 'px,0) scale(' + scale + ')';
    this.stage.hidden = false;
  },
});

// Concert effects. Playback and marker geometry remain independent.
document.addEventListener('DOMContentLoaded', () => {
  // Offline samples of the clips every 1.5 s. Tens encode 20-degree
  // hue steps, units encode relative brightness. No frame reads on the phone.
  const cues = {
    "video1": [107, 106, 107, 107, 103, 105, 18, 18, 97, 97, 97, 97, 97, 96, 16, 95, 104, 25, 27, 105, 15, 103, 98, 97, 97, 106, 97, 103, 103, 104, 104, 94, 105, 97, 96, 96, 106, 106, 105, 0, 92],
    "video2": [12, 11, 101, 101, 13, 29, 8, 6, 101, 104, 104, 104, 105, 105, 103, 101, 23, 4, 13, 82, 16, 17, 4, 4, 6, 6, 15, 16, 16, 97, 97, 96, 4, 15, 6, 7, 93, 15, 7, 12, 102, 102, 15, 0, 12],
    "video3": [112, 112, 112, 112, 112, 113, 113, 113, 113, 102, 115, 112, 102, 105, 106, 105, 105, 105, 105, 105, 106, 102, 102, 114, 114, 115, 106, 105, 115, 114, 0, 0],
    "video4": [106, 105, 105, 15, 15, 15, 15, 15, 105, 105, 113, 113, 6, 6, 117, 117, 107, 102, 107, 105, 106, 105, 16, 16, 16, 15, 15, 105, 104, 104, 104, 105, 105, 16, 112, 112, 106, 106, 106, 105, 24, 112, 16, 112, 102, 0, 101],
    "video5": [103, 103, 104, 124, 104, 104, 103, 105, 104, 104, 115, 105, 113, 103, 103, 105, 104, 104, 105, 104, 103, 3, 3, 15, 15, 105, 104, 13, 13, 12, 13, 103, 102, 102, 104, 103, 103, 102, 103, 103, 103, 103, 122, 122, 104, 103, 103, 3, 3, 2, 3, 104, 104, 103, 103, 104, 103, 104, 4, 4, 104, 103, 104, 104, 103, 103, 104, 102, 103, 174, 105, 102, 102, 112, 0, 121],
    "video6": [114, 106, 115, 104, 104, 116, 104, 106, 114, 114, 104, 114, 102, 104, 104, 104, 105, 103, 105, 103, 103, 104, 104, 103, 104, 104, 117, 105, 105, 6, 16, 14, 104, 15, 106, 113, 113, 115, 115, 14, 104, 13, 104, 105, 105, 105, 104, 105, 106, 105, 115, 104, 8, 114, 104, 104, 103, 167, 166, 106, 107, 106, 105, 112, 103, 113, 105, 115, 115, 105, 114, 106, 105, 114, 15, 105, 166, 166, 166, 131, 133],
    "video7": [103, 103, 106, 15, 3, 103, 104, 113, 7, 6, 6, 6, 4, 5, 4, 14, 4, 103, 104, 104, 103, 103, 102, 93, 93, 93, 106, 106, 104, 6, 6, 5, 102, 92, 92, 107, 96, 96, 106, 105, 105, 105, 105, 105, 115, 103, 2, 2, 14, 105, 6, 92, 91, 177, 0, 173],
    "video8": [93, 103, 103, 8, 174, 102, 102, 102, 124, 104, 15, 5, 5, 3, 24, 115, 103, 104, 103, 102, 103, 12, 102, 2, 2, 3, 3, 102, 5, 15, 114, 14, 105, 16, 16, 105, 103, 112, 103, 113, 113, 93, 14, 14, 105, 115, 103, 103, 102, 103, 103, 6, 24, 104, 105, 103, 112, 102, 113, 102, 103, 102, 15, 114, 104, 104, 4, 14, 14, 4, 114, 6, 5, 123, 104, 102, 124, 113, 124, 107, 105, 103, 13, 15, 104, 104, 103, 115, 103, 105, 115, 101, 115, 123, 12, 173, 106, 105, 105, 105, 115, 4, 4, 94, 93, 3, 14, 14, 144, 105, 104, 105, 105, 103, 103, 15, 14, 14, 104, 104, 114, 114, 135, 3, 14, 14, 12, 14, 112, 112, 115, 14, 3, 4, 123, 5, 5, 6, 114, 108, 108, 40, 100, 100, 100, 114, 118, 116, 115, 113, 115, 15, 25, 16, 26, 16, 28, 27, 27, 28, 18, 27, 26, 26, 104, 104, 16, 19, 12, 15, 103, 105, 12, 12, 13, 16, 15, 15, 18, 18, 110, 100, 100, 100, 100, 0, 0]
  };
  const stage = document.getElementById('carousel');
  const lights = document.getElementById('concert-lights');
  const button = document.getElementById('sticks-toggle');
  const crowd = document.getElementById('crowd');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // Two small rows sway as units. Individual sticks have no animation loops.
  [...crowd.children].forEach((row, layer) => {
    const count = layer ? 15 : 22;
    for (let i = 0; i < count; i++) {
      const stick = document.createElement('i');
      stick.style.left = ((i + .5) * 100 / count) + '%';
      stick.style.height = (24 + layer * 24 + (i * 31 + layer * 11) % 44) + '%';
      stick.style.transform = 'rotate(' + ((i * 13 + layer * 5) % 29 - 14) + 'deg)';
      row.appendChild(stick);
    }
  });

  let found = false, opened = false, sticks = false, limited = false;
  let lastCue, lastFrame, samples, slow, frameId;
  const halos = lights.querySelectorAll('.halo');
  let front = 0;

  function syncLight() {
    if (!found || document.hidden || document.body.classList.contains('expanded')) return;
    const video = stage.querySelector('video[data-slot="0"]');
    if (!video || !cues[video.id]) return;
    const timeline = cues[video.id];
    const index = limited || motion.matches ? 0 : Math.floor(video.currentTime / 1.5);
    const cue = timeline[Math.min(index, timeline.length - 1)];
    if (cue === lastCue) return;
    lastCue = cue;
    const hue = Math.floor(cue / 10) * 20;
    const level = cue % 10;
    const color = 'hsl(' + (hue || 348) + ',100%,' + (58 + level * 2) + '%)';
    front = 1 - front;
    halos[front].style.color = color;
    halos[front].style.opacity = String(.42 + level * .06);
    halos[1 - front].style.opacity = '0';
    button.style.setProperty('--accent', color);
  }

  // Use the browser's video clock, including after swipes and looping.
  for (const video of stage.querySelectorAll('video')) {
    video.addEventListener('playing', syncLight);
    video.addEventListener('timeupdate', syncLight);
  }
  function monitor(now) {
    if (lastFrame) {
      samples++;
      if (now - lastFrame > 45) slow++;
      if (samples >= 24) {
        if (slow >= 10) {
          limited = true;
          update();
          return;
        }
        samples = slow = 0;
      }
    }
    lastFrame = now;
    frameId = requestAnimationFrame(monitor);
  }
  function update() {
    cancelAnimationFrame(frameId);
    const visible = found && !document.hidden && !document.body.classList.contains('expanded');
    const still = limited || motion.matches;
    button.hidden = !visible;
    crowd.hidden = !visible || !sticks;
    button.setAttribute('aria-pressed', String(sticks));
    crowd.classList.toggle('still', still);
    lights.classList.toggle('still', still);
    if (!visible || still) lights.classList.remove('opening');
    if (!visible) return;
    syncLight();
    if (!opened) {
      opened = true;
      if (!still) lights.classList.add('opening');
    }
    if (!still) {
      lastFrame = samples = slow = 0;
      frameId = requestAnimationFrame(monitor);
    }
  }
  button.addEventListener('click', () => { sticks = !sticks; update(); });
  lights.addEventListener('animationend', event => {
    if (event.animationName === 'concert-intro') lights.classList.remove('opening');
  });
  document.addEventListener('ar-target-found', () => {
    found = true;
    // The carousel sets its active clip synchronously after this event.
    queueMicrotask(update);
  });
  document.addEventListener('ar-target-lost', () => { found = false; update(); });
  document.addEventListener('visibilitychange', update);
  motion.addEventListener?.('change', update);
  new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['class'] });
});
