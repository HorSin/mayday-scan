(() => {
  const dialog = document.getElementById('booth');
  const open = document.getElementById('open-booth');
  const find = selector => dialog.querySelector(selector);
  const video = find('video');
  const canvas = find('canvas');
  const photo = find('img');
  const status = find('p');
  const countdown = find('output');
  const live = find('#booth-live');
  const review = find('#booth-review');
  const timer = find('#booth-timer');
  const flip = find('#booth-flip');
  const shutter = find('#booth-shutter');
  const save = find('#booth-save');
  const share = find('#booth-share');
  const retry = find('#booth-retry');
  const picker = find('#booth-frames');
  // Bounds in the 1440 × 2058 export. Each supplied design has different margins.
  const frames = [
    { name: 'Mayday', color: 'linear-gradient(120deg,#58b9f4,#f89dbd,#ffe143)', left: 23, right: 1419, bottom: 1660 },
    { name: 'ashin_ig', color: '#f49eba', left: 57, right: 1382, bottom: 1821 },
    { name: 'm0oo0nster', color: '#fa8671', left: 74, right: 1384, bottom: 1801 },
    { name: 'mayday_ming', color: '#64bbf0', left: 68, right: 1388, bottom: 1813 },
    { name: 'maydaybass', color: '#ffdf32', left: 41, right: 1374, bottom: 1829 },
    { name: 'mayday_stone', color: '#43d8a3', left: 57, right: 1391, bottom: 1833 }
  ];
  let selected = 0, bounds;
  const choices = frames.map(({color}, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.setProperty('--swatch', color);
    button.textContent = index + 1;
    button.onclick = () => selectFrame(index);
    picker.append(button);
    return button;
  });
  const messages = {
    en: {
      title: 'Photo Booth', choose: 'Choose frame', loading: 'Loading frame…', take: 'Take photo', timer: '3-second timer', flip: 'Switch camera',
      retake: 'Retake', save: 'Save photo', waiting: 'Opening camera…', ready: 'Tap the white button to take a photo.',
      saved: 'Save your photo or press and hold the image.', unavailable: 'Camera unavailable. Check camera access and try again.',
      frame: 'Could not load the frame. Check your connection.', failed: 'Could not create the photo. Please try again.', share: 'Could not share. Try Save photo.'
    },
    zh: {
      title: '拍照亭', choose: '选择相框', loading: '正在加载相框…', take: '拍照', timer: '3 秒倒计时', flip: '切换摄像头',
      retake: '重拍', save: '保存照片', waiting: '正在开启摄像头…', ready: '轻触白色按钮拍照。',
      saved: '点击保存照片，或长按图片保存。', unavailable: '无法使用摄像头，请检查相机权限后重试。',
      frame: '相框加载失败，请检查网络连接。', failed: '无法生成照片，请重试。', share: '分享失败，请尝试保存照片。'
    },
    'zh-Hant': {
      title: '拍照亭', choose: '選擇相框', loading: '正在載入相框…', take: '拍照', timer: '3 秒倒數', flip: '切換鏡頭',
      retake: '重拍', save: '儲存照片', waiting: '正在開啟相機…', ready: '輕觸白色按鈕拍照。',
      saved: '點選儲存照片，或長按圖片儲存。', unavailable: '無法使用相機，請檢查相機權限後再試。',
      frame: '相框載入失敗，請檢查網路連線。', failed: '無法產生照片，請再試一次。', share: '分享失敗，請嘗試儲存照片。'
    }
  };
  let m, file, url, mirrored, clock, frame;
  let facing = 'user', session = 0;
  function translate() {
    m = messages[language];
    open.querySelector('span').textContent = find('h2').textContent = photo.alt = m.title;
    for (const [btn, label] of [[find('#booth-close'), t.ticket.exit], [timer, m.timer], [flip, m.flip], [shutter, m.take]]) {
      btn.title = label;
      btn.setAttribute('aria-label', label);
    }
    find('#booth-retake').textContent = m.retake;
    save.textContent = m.save;
    picker.setAttribute('aria-label', m.choose);
    choices.forEach((button, index) => {
      button.title = index ? frames[index].name : t.band;
      button.setAttribute('aria-label', (index + 1) + ' · ' + button.title);
    });
    share.textContent = t.ticket.send;
    retry.textContent = t.retry;
  }
  translate();
  document.addEventListener('mayday-language', translate);

  function stop() {
    clearInterval(clock);
    countdown.hidden = true;
    video.srcObject?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
  }
  function reset() {
    session++;
    stop();
    picker.hidden = live.hidden = review.hidden = retry.hidden = photo.hidden = true;
    photo.removeAttribute('src');
    save.removeAttribute('href');
    if (url) URL.revokeObjectURL(url);
    url = file = null;
  }
  function close() {
    reset();
    canvas.width = canvas.height = 0;
    frame = null;
    dialog.close();
  }

  // Only remove white background connected to the camera opening. The
  // enclosed whites of eyes and glasses must remain part of the artwork.
  function paintFrame() {
    canvas.width = 1440;
    canvas.height = 2058;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
    const {left, right, bottom} = frames[selected];
    const x = left, y = 365, width = right - left, height = bottom - y;
    bounds = {x, y, width, height};
    video.style.left = 100 * x / canvas.width + '%';
    video.style.top = 100 * y / canvas.height + '%';
    video.style.width = 100 * width / canvas.width + '%';
    video.style.height = 100 * height / canvas.height + '%';

    // The upper portion is blank in all six frames. Trace just the lower
    // portion once when a frame changes, never on the live video loop.
    const top = 1240;
    ctx.clearRect(x, y, width, top - y);
    const mask = ctx.getImageData(x, top, width, bottom - top);
    const data = mask.data;
    const queue = new Uint32Array(data.length / 4);
    let count = 0;
    function visit(i) {
      const offset = 4 * i;
      if (!data[offset + 3] || Math.min(data[offset], data[offset+1], data[offset+2]) < 225) return;
      data[offset + 3] = 0;
      queue[count++] = i;
    }
    visit(0);
    for (let head = 0; head < count; head++) {
      const i = queue[head];
      if (i >= width) visit(i - width);
      if (i + width < queue.length) visit(i + width);
      if (i % width) visit(i - 1);
      if (i % width !== width - 1) visit(i + 1);
    }
    ctx.putImageData(mask, x, top);
  }

  function lockControls(locked) {
    shutter.disabled = timer.disabled = flip.disabled = locked;
    choices.forEach(button => button.disabled = locked);
  }

  async function selectFrame(index) {
    const id = session;
    selected = index;
    lockControls(true);
    status.textContent = m.loading;
    try {
      if (!frame || frame.dataset.index !== String(index)) {
        frame = new Image();
        frame.dataset.index = index;
        frame.src = './frame' + (index + 1) + '.jpg?v=1';
      }
      await frame.decode();
      if (id !== session) return;
      paintFrame();
      choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      save.download = t.band + '-' + (index + 1) + '.jpg';
      status.textContent = m.ready;
      picker.hidden = live.hidden = false;
      lockControls(false);
    } catch {
      if (id !== session) return;
      frame = null;
      fail(m.frame);
    }
  }

  function fail(message) {
    reset();
    status.textContent = message;
    retry.hidden = false;
  }

  async function start() {
    reset();
    const id = session;
    canvas.width = 0;
    status.textContent = m.waiting;
    if (!navigator.mediaDevices?.getUserMedia) return fail(t.unsupported);
    try {
      const camera = navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: {ideal: facing}, width: {ideal: 1440}, height: {ideal: 1440} }
      });
      const stream = await camera;
      if (id !== session) return stream.getTracks().forEach(track => track.stop());
      if (document.hidden) {
        stream.getTracks().forEach(track => track.stop());
        close();
        return;
      }
      video.srcObject = stream;
      const track = stream.getVideoTracks()[0];
      facing = track.getSettings().facingMode || facing;
      mirrored = facing === 'user';
      video.style.transform = mirrored ? 'scaleX(-1)' : '';
      track.onended = () => { if (id === session) fail(m.unavailable); };
      await video.play();
      if (id !== session) return;
      await selectFrame(selected);
    } catch {
      if (id === session) fail(m.unavailable);
    }
  }

  function capture() {
    const id = session;
    const w = video.videoWidth, h = video.videoHeight;
    if (!w || !h) return fail(m.unavailable);
    // The camera draws only into a separate, window-sized snapshot. Keep
    // the live overlay intact, including its transparent photo opening.
    const {x, y, width, height} = bounds;
    const scale = Math.max(width / w, height / h);
    const output = document.createElement('canvas');
    const ctx = output.getContext('2d', { willReadFrequently: true });
    try {
      output.width = width;
      output.height = height;
      ctx.translate(width / 2, height / 2);
      if (mirrored) ctx.scale(-1, 1);
      ctx.drawImage(video, -w * scale / 2, -h * scale / 2, w * scale, h * scale);
      const camera = ctx.getImageData(0, 0, width, height).data;
      stop();
      const windowPixels = canvas.getContext('2d').getImageData(x, y, width, height);
      const pixels = windowPixels.data;
      // Only fill the clear parts of the preview. Preserve opaque artwork
      // byte-for-byte and blend the antialiased edges once per capture.
      for (let i = 0; i < pixels.length; i += 4) {
        const alpha = pixels[i + 3];
        if (alpha === 255) continue;
        for (let c = i; c < i + 3; c++) {
          pixels[c] = (pixels[c] * alpha + camera[c] * (255 - alpha)) / 255;
        }
        pixels[i + 3] = 255;
      }
      // Resizing resets the selfie transform. No video is drawn on the frame.
      output.width = canvas.width;
      output.height = canvas.height;
      ctx.drawImage(frame, 0, 0, output.width, output.height);
      ctx.putImageData(windowPixels, x, y);
    } catch {
      output.width = output.height = 0;
      return fail(m.failed);
    }
    picker.hidden = live.hidden = true;
    status.textContent = '';
    output.toBlob(blob => {
      output.width = output.height = 0;
      if (session !== id) return;
      if (!blob) return fail(m.failed);
      url = URL.createObjectURL(blob);
      save.href = photo.src = url;
      photo.hidden = review.hidden = false;
      status.textContent = m.saved;
      file = new File([blob], save.download, {type: blob.type});
      share.hidden = !(navigator.share && navigator.canShare?.({files: [file]}));
    }, 'image/jpeg', .94);
  }

  open.onclick = () => {
    dialog.showModal();
    facing = 'user';
    start();
  };
  timer.onclick = () => timer.setAttribute('aria-pressed', String(timer.getAttribute('aria-pressed') !== 'true'));
  flip.onclick = () => {
    facing = facing === 'user' ? 'environment' : 'user';
    start();
  };
  shutter.onclick = () => {
    lockControls(true);
    if (timer.getAttribute('aria-pressed') !== 'true') return capture();
    let left = 3;
    countdown.textContent = left;
    countdown.hidden = false;
    clock = setInterval(() => {
      if (--left) countdown.textContent = left;
      else capture();
    }, 1000);
  };
  share.onclick = async () => {
    try { await navigator.share({files: [file]}); }
    catch (error) { if (error.name !== 'AbortError') status.textContent = m.share; }
  };
  find('#booth-retake').onclick = retry.onclick = start;
  find('#booth-close').onclick = close;
  dialog.oncancel = event => { event.preventDefault(); close(); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open && video.srcObject) close();
  });
  window.addEventListener('pagehide', close);
})();
