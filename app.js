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
    title: 'Welcome',
    instructions: 'Grant camera permissions and point your camera at the image to see the magic!',
    start: 'Start Camera',
    scanning: 'Looking for the image…',
    scanInstruction: 'Point your camera at this image',
    lost: 'Point your camera at the image',
    permissionDenied: 'Camera access was denied. Please enable camera permissions in your browser settings and try again.',
    retry: 'Try Again',
  },
  zh: {
    title: '欢迎',
    instructions: '请允许使用摄像头，并将摄像头对准图片，见证奇迹的发生！',
    start: '启动摄像头',
    scanning: '正在寻找图片…',
    scanInstruction: '请将摄像头对准此图片',
    lost: '请将摄像头对准图片',
    permissionDenied: '摄像头访问被拒绝。请在浏览器设置中启用摄像头权限后重试。',
    retry: '重试',
  },
  es: {
    title: 'Bienvenido',
    instructions: '¡Concede permiso para usar la cámara y apúntala a la imagen para ver la magia!',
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

// MindAR 1.2.5 hardcodes its video constraints. Customize just its camera
// setup so tracking starts with the final stream size, without a second request.
async function startWideCamera() {
  const video = this.video = document.createElement('video');
  video.autoplay = video.muted = video.playsInline = true;
  video.style.cssText = 'position:absolute;top:0;left:0;z-index:-2';
  this.container.appendChild(video);
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'environment', resizeMode: { ideal: 'none' } },
    });
    const track = stream.getVideoTracks()[0];
    let adjusting = false;
    let monitor;
    async function widen() {
      if (adjusting || track.readyState !== 'live') return;
      adjusting = true;
      try {
        const min = track.getCapabilities?.()?.zoom?.min;
        if (!Number.isFinite(min)) return;
        const current = track.getSettings().zoom;
        if (current !== min) {
          await track.applyConstraints({
            ...track.getConstraints(),
            advanced: [{ zoom: min }],
          });
        }
        // Watch only tracks with verifiable zoom control. Stop if the browser
        // ignores the request rather than repeatedly reconfiguring the camera.
        if (track.getSettings().zoom !== min) clearInterval(monitor);
        else if (!monitor) monitor = setInterval(widen, 1000);
      } catch (error) {
        clearInterval(monitor);
        console.warn('Camera zoom unavailable', error.name);
      } finally {
        adjusting = false;
      }
    }
    function stopMonitoring() {
      clearInterval(monitor);
      video.removeEventListener('playing', widen);
      track.removeEventListener('unmute', widen);
    }
    track.addEventListener('ended', stopMonitoring, { once: true });
    window.addEventListener('pagehide', stopMonitoring, { once: true });
    await widen();
    // A camera may restore its saved zoom when the preview starts or resumes.
    video.addEventListener('playing', widen);
    track.addEventListener('unmute', widen);
    video.addEventListener('loadedmetadata', () => {
      video.width = video.videoWidth;
      video.height = video.videoHeight;
      this._startAR();
    }, { once: true });
    video.srcObject = stream;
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
  });

  sceneEl.addEventListener('arError', () => {
    clearTimeout(loadTimeout);
    const camera = sceneEl.systems['mindar-image-system']?.video;
    if (camera && !camera.srcObject) camera.remove();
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
      const next = camera.videoWidth / camera.videoHeight;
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

    // Activate media during the gesture without waiting for video downloads.
    for (const video of document.querySelectorAll('video[id^="video"]')) {
      if (!video.src) video.src = video.dataset.src;
      video.play()?.catch(() => {});
      video.pause();
    }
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

// ---------------------------------------------------------------------------
// video-carousel A-Frame component
// All 3D scene manipulation lives here, scoped to the target entity.
// ---------------------------------------------------------------------------
AFRAME.registerComponent('video-carousel', {
  schema: {
    swipeThreshold: { type: 'number', default: 40 },
  },

  init: function () {
    this.mod = (n, m) => ((n % m) + m) % m;
    this.activeIndex = 0;
    this.found = false;

    this.videos = [1, 2, 3, 4, 5].map((i) => document.getElementById(`video${i}`));
    this.slots = Array.from(this.el.querySelectorAll('.carousel-slot'));

    // Target transforms keyed by signed offset from the active slot (-2..+2).
    // +2 and -2 share the same look (they sit directly behind ±1) but mirrored.
    const DEG = Math.PI / 180;
    const FLOAT_Y = 1.4; // lifts the carousel clear above the (portrait) target image plane (~0.75 half-height + larger plane half-height of 0.75)
    const FLOAT_Z = 0.3; // brings the carousel forward, toward the camera
    this.slotConfigs = {
      0: { position: [0, FLOAT_Y, 0.05 + FLOAT_Z], rotationY: 0, scale: 1, opacity: 1 },
      1: { position: [0.55, FLOAT_Y, 0 + FLOAT_Z], rotationY: -35 * DEG, scale: 0.7, opacity: 0.55 },
      [-1]: { position: [-0.55, FLOAT_Y, 0 + FLOAT_Z], rotationY: 35 * DEG, scale: 0.7, opacity: 0.55 },
      2: { position: [0.85, FLOAT_Y, -0.1 + FLOAT_Z], rotationY: -50 * DEG, scale: 0.5, opacity: 0.25 },
      [-2]: { position: [-0.85, FLOAT_Y, -0.1 + FLOAT_Z], rotationY: 50 * DEG, scale: 0.5, opacity: 0.25 },
    };

    this._targets = this.slots.map(() => null);

    // Smoothed world transform for the anchor entity itself — prevents the
    // "lever arm" amplification of pose-estimation jitter on floating elements.
    this._anchorPos = null;
    this._anchorQuat = null;

    this.onTargetFound = this.onTargetFound.bind(this);
    this.onTargetLost = this.onTargetLost.bind(this);
    this.onTouchStart = this.onTouchStart.bind(this);
    this.onTouchEnd = this.onTouchEnd.bind(this);

    this.el.addEventListener('targetFound', this.onTargetFound);
    this.el.addEventListener('targetLost', this.onTargetLost);

    const canvas = this.el.sceneEl.canvas;
    canvas.addEventListener('touchstart', this.onTouchStart, { passive: true });
    canvas.addEventListener('touchend', this.onTouchEnd, { passive: false });

    this.layoutCarousel();
  },

  remove: function () {
    this.el.removeEventListener('targetFound', this.onTargetFound);
    this.el.removeEventListener('targetLost', this.onTargetLost);
    const canvas = this.el.sceneEl.canvas;
    canvas.removeEventListener('touchstart', this.onTouchStart);
    canvas.removeEventListener('touchend', this.onTouchEnd);
  },

  onTargetFound: function () {
    this.found = true;
    // Reset smoothed anchor so it snaps to the initial pose instead of lerping
    // in from whatever stale position was last set.
    this._anchorPos = null;
    this._anchorQuat = null;
    document.dispatchEvent(new CustomEvent('ar-target-found'));
    this.playActiveVideo();
  },

  onTargetLost: function () {
    this.found = false;
    document.dispatchEvent(new CustomEvent('ar-target-lost'));
    this.pauseAllVideos();
  },

  onTouchStart: function (e) {
    const touch = e.changedTouches[0];
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
  },

  onTouchEnd: function (e) {
    if (this.touchStartX === undefined) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - this.touchStartX;
    const dy = touch.clientY - this.touchStartY;
    if (Math.abs(dx) > this.data.swipeThreshold && Math.abs(dx) > Math.abs(dy)) {
      e.preventDefault();
      // Swipe left -> reveal next video (index + 1); swipe right -> previous.
      this.setActive(this.mod(this.activeIndex + (dx < 0 ? 1 : -1), this.slots.length));
    }
  },

  setActive: function (newIndex) {
    if (newIndex === this.activeIndex) return;
    this.activeIndex = newIndex;
    this.layoutCarousel();
    if (this.found) this.playActiveVideo();
  },

  // Computes the desired end-state transform for every slot and stores it;
  // tick() interpolates toward these targets every frame.
  layoutCarousel: function () {
    const count = this.slots.length;
    this.slots.forEach((slotEl, i) => {
      // Signed shortest offset in range [-2, +1] for 4 items, then fold +2/-2.
      let offset = this.mod(i - this.activeIndex + 2, count) - 2;
      const cfg = this.slotConfigs[offset] !== undefined
        ? this.slotConfigs[offset]
        : this.slotConfigs[Math.sign(offset) * 2];

      const quaternion = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0, cfg.rotationY, 0)
      );

      this._targets[i] = {
        position: new THREE.Vector3(cfg.position[0], cfg.position[1], cfg.position[2]),
        quaternion,
        scale: new THREE.Vector3(cfg.scale, cfg.scale, cfg.scale),
        opacity: cfg.opacity,
      };
    });
  },

  tick: function (time, deltaMs) {
    if (!this._targets) return;
    const dt = deltaMs || 16;

    // --- Step 1: smooth the anchor entity itself in world space.
    // MindAR writes a raw jittery pose to this.el.object3D each system-tick.
    // We read that raw pose, lerp our smoothed copy toward it, then write the
    // smoothed pose back. This eliminates the "lever arm" effect that makes
    // elements floating above the anchor shake far more than the anchor itself.
    if (this.found) {
      const anchorObj = this.el.object3D;
      if (!this._anchorPos) {
        // First frame after target found — snap immediately, no lerp.
        this._anchorPos = anchorObj.position.clone();
        this._anchorQuat = anchorObj.quaternion.clone();
      } else {
        const ka = 1 - Math.exp(-dt / 80); // responsive to real movement
        this._anchorPos.lerp(anchorObj.position, ka);
        this._anchorQuat.slerp(anchorObj.quaternion, ka);
      }
      anchorObj.position.copy(this._anchorPos);
      anchorObj.quaternion.copy(this._anchorQuat);
    }

    // --- Step 2: lerp each slot to its layout target (carousel animation).
    const k = 1 - Math.exp(-dt / 220);
    this.slots.forEach((slotEl, i) => {
      const target = this._targets[i];
      if (!target) return;

      const obj = slotEl.object3D;
      obj.position.lerp(target.position, k);
      obj.quaternion.slerp(target.quaternion, k);
      obj.scale.lerp(target.scale, k);

      const mesh = slotEl.getObject3D('mesh');
      if (mesh && mesh.material) {
        mesh.material.opacity = THREE.MathUtils.lerp(mesh.material.opacity, target.opacity, k);
      }
    });
  },

  playActiveVideo: function () {
    this.videos.forEach((video, i) => {
      if (i === this.activeIndex) {
        video.muted = false;
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        video.pause();
        video.muted = true;
      }
    });
  },

  // Pause without resetting currentTime so playback resumes where it left
  // off once the target is re-detected (per spec: "pauses", not "restarts").
  pauseAllVideos: function () {
    this.videos.forEach((video) => video.pause());
  },
});
