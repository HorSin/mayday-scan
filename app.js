// ---------------------------------------------------------------------------
// bfcache guard — iOS restores pages from the back-forward cache with stale
// MindAR/WebGL state, causing a frozen screen. Force a clean reload instead.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) window.location.reload();
});

// ---------------------------------------------------------------------------
// i18n
// ---------------------------------------------------------------------------
const translations = {
  en: {
    wide: 'Wide',
    standard: 'Standard',
    lens: 'Rear camera',
    tryLens: 'Choose a rear camera to try as the wide lens.',
    noWide: 'This browser offers no 0.6× setting or separate wide lens.',
    failed: 'Could not switch cameras.',
    restart: 'Camera stopped. Reload to restart.',
    instructions: 'Scan your Mayday photo and swipe through eight concert clips.',
    start: 'Start Camera',
    scanning: 'Looking for the image…',
    scanInstruction: 'Point your camera at this image',
    lost: 'Point your camera at the image',
    permissionDenied: 'Camera access was denied. Please enable camera permissions in your browser settings and try again.',
    retry: 'Try Again',
  },
  zh: {
    wide: '广角',
    standard: '标准',
    lens: '后置摄像头',
    tryLens: '请选择一个后置摄像头试用广角。',
    noWide: '浏览器未提供 0.6× 或独立广角镜头。',
    failed: '无法切换摄像头。',
    restart: '摄像头已停止，请刷新页面。',
    instructions: '扫描五月天照片，左右滑动浏览八段演唱会视频。',
    start: '启动摄像头',
    scanning: '正在寻找图片…',
    scanInstruction: '请将摄像头对准此图片',
    lost: '请将摄像头对准图片',
    permissionDenied: '摄像头访问被拒绝。请在浏览器设置中启用摄像头权限后重试。',
    retry: '重试',
  },
  es: {
    wide: 'Gran angular',
    standard: 'Normal',
    lens: 'Cámara trasera',
    tryLens: 'Elige una cámara trasera para probar el gran angular.',
    noWide: 'El navegador no ofrece 0.6× ni otro gran angular.',
    failed: 'No se pudo cambiar de cámara.',
    restart: 'Cámara detenida. Recarga la página.',
    instructions: 'Escanea tu foto de Mayday y desliza para ver ocho videos del concierto.',
    start: 'Iniciar cámara',
    scanning: 'Buscando la imagen…',
    scanInstruction: 'Apunta la cámara hacia esta imagen',
    lost: 'Apunta la cámara hacia la imagen',
    permissionDenied: 'Se denegó el acceso a la cámara. Habilita los permisos de la cámara en la configuración de tu navegador e inténtalo de nuevo.',
    retry: 'Reintentar',
  },
};

function getLang() {
  const lang = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return translations[lang] ? lang : 'en';
}

const t = translations[getLang()];

function applyTranslations() {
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

  const sceneEl = document.querySelector('a-scene');
  const onboardingEl = document.getElementById('onboarding');
  const messageEl = document.getElementById('onboarding-message');
  const statusEl = document.getElementById('onboarding-status');
  const startBtn = document.getElementById('start-btn');
  const hintEl = document.getElementById('hint');
  const scanningOverlayEl = document.getElementById('scanning-overlay');

  let started = false;
  let foundOnce = false;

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
    messageEl.textContent = t.permissionDenied;
    setStatus('');
    startBtn.textContent = t.retry;
    startBtn.disabled = false;
    started = false;
  }

  function hideOnboarding() {
    if (foundOnce) return;
    foundOnce = true;
    onboardingEl.classList.add('hidden');
  }

  // Guard: getUserMedia unavailable in WKWebView, non-HTTPS, or old browsers.
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    messageEl.innerHTML =
      'Camera not supported in this browser.<br>' +
      'Please open this link in <strong>Safari</strong>.';
    startBtn.style.display = 'none';
    return;
  }

  // Enable the button once a tap can request the camera synchronously.
  function enableScanner() {
    startBtn.disabled = false;
    setStatus('');
  }
  if (sceneEl.hasLoaded) enableScanner();
  else {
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
    startBtn.disabled = true;
    messageEl.textContent = t.instructions;
    setStatus('📷 ' + t.start);

    // MindAR 1.2.5 requests the camera inside start(). Keep it first on tap.
    const mindSystem = sceneEl.systems['mindar-image-system'];
    try {
      mindSystem._startVideo = startWideCamera;
      mindSystem.start();
    } catch (error) {
      console.error('AR startup failed', error);
      setStatus('AR could not start. Reload this page.');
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
      setStatus('⏳ Loading AR engine…');
      loadTimeout = setTimeout(() => {
        setStatus('AR is taking longer than expected. Reload if scanning does not start.');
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
    this.point = new THREE.Vector3();
    this.axis = new THREE.Vector3();
    this.active = 0;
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
      video.muted = false;
      video.play().catch(() => {});
    };
  },

  remove() {
    this.frame.removeEventListener('touchstart', this.startSwipe);
    this.frame.removeEventListener('touchend', this.endSwipe);
    this.stage.onclick = null;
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
    active.muted = false;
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
    const camera = this.el.sceneEl.camera;
    const pose = this.el.object3D.matrix;
    const point = this.point.setFromMatrixPosition(pose).applyMatrix4(camera.matrixWorldInverse);
    if (point.z >= 0) return;
    const width = this.frame.clientWidth;
    const height = this.frame.clientHeight;
    const scale = this.axis.setFromMatrixColumn(pose, 0).length();
    const projected = scale * height * camera.projectionMatrix.elements[5] / (-2 * point.z);
    point.applyMatrix4(camera.projectionMatrix);
    const limit = Math.min(width * 0.58, height * 0.46);
    const size = Math.min(limit, Math.max(limit * 0.62, projected * 1.15));
    const half = size * 8 / 9;
    const x = THREE.MathUtils.clamp((1 + point.x) * width / 2, size * 0.55, width - size * 0.55);
    const y = THREE.MathUtils.clamp((1 - point.y) * height / 2 - projected * 0.7 - half,
      half + height * 0.04, height - half - height * 0.06);
    const k = this.x === null ? 1 : 1 - Math.exp(-(delta || 16) / 85);
    this.x = THREE.MathUtils.lerp(this.x || 0, x, k);
    this.y = THREE.MathUtils.lerp(this.y || 0, y, k);
    this.size = THREE.MathUtils.lerp(this.size || 0, size, k);
    this.stage.style.transform = 'translate3d(' + this.x + 'px,' + this.y + 'px,0) scale(' + this.size / 180 + ')';
    this.stage.hidden = false;
  },
});
