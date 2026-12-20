(() => {
  const dialog = document.querySelector('#souvenir');
  const open = document.querySelector('#get-ticket');
  const close = dialog.querySelector('#ticket-close');
  const preview = dialog.querySelector('img');
  const name = dialog.querySelector('input');
  const save = dialog.querySelector('a');
  const share = dialog.querySelector('#ticket-share');
  const status = dialog.querySelector('p');
  const copy = {
    en: ['Get My Ticket', 'My Concert Ticket', 'Close', 'Name on ticket', 'Your name', 'Save Ticket', 'Share',
      'Creating your ticket…', 'Enter a name to save your ticket.', 'You can also press and hold the ticket to save it.', 'Close and reopen the ticket to retry.', 'Sharing failed. Try Save Ticket.'],
    zh: ['领取我的纪念票', '我的演唱会纪念票', '关闭', '票面姓名', '你的名字', '保存纪念票', '分享',
      '正在制作纪念票…', '输入姓名即可保存纪念票。', '也可以长按票面保存图片。', '请关闭纪念票并重新打开。', '分享失败，请尝试保存纪念票。'],
    es: ['Obtener mi entrada', 'Mi entrada de recuerdo', 'Cerrar', 'Nombre en la entrada', 'Tu nombre', 'Guardar entrada', 'Compartir',
      'Creando tu entrada…', 'Escribe tu nombre para guardar la entrada.', 'También puedes mantener pulsada la imagen para guardarla.', 'Cierra y vuelve a abrir la entrada.', 'No se pudo compartir. Intenta guardar la entrada.']
  };
  const [get, title, exit, label, placeholder, download, send, loading, prompt, hint, error, failed] =
    copy[navigator.language.slice(0, 2)] || copy.en;
  open.querySelector('span').textContent = get;
  dialog.querySelector('h2').textContent = title;
  close.setAttribute('aria-label', exit);
  dialog.querySelector('label').textContent = label;
  name.placeholder = placeholder;
  save.textContent = download;
  share.textContent = send;

  // Keep the same souvenir details while editing or reopening during this visit.
  const seat = 'VIP ' + 'ABCDE'[Math.floor(Math.random() * 5)] + String(1 + Math.floor(Math.random() * 30)).padStart(2, '0');
  const serial = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase();
  let poster, file, url, timer, revision = 0;

  function draw(fan) {
    const canvas = document.createElement('canvas');
    canvas.width = 1440;
    canvas.height = 2400;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(poster, 0, 0, 1440, 1920);
    const ink = ctx.createLinearGradient(0, 1920, 1440, 2400);
    ink.addColorStop(0, '#220710');
    ink.addColorStop(1, '#660d18');
    ctx.fillStyle = ink;
    ctx.fillRect(0, 1920, 1440, 480);
    ctx.strokeStyle = '#e78979';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 14]);
    ctx.beginPath();
    ctx.moveTo(0, 1922);
    ctx.lineTo(1440, 1922);
    ctx.stroke();
    const gold = '#ffc7a1';
    function text(value, x, y, size, width, color = '#fff4e5', align = 'left') {
      ctx.font = 'bold ' + size + 'px Arial, sans-serif';
      ctx.textAlign = align;
      ctx.fillStyle = color;
      ctx.fillText(value, x, y, width);
    }
    text('MAYDAY   /   FAN SOUVENIR', 68, 2013, 42, 760, gold);
    text('31 DEC 2026', 1372, 2013, 44, 480, gold, 'right');
    text(fan || 'MAYDAY FAN', 68, 2156, 106, 930);
    text(seat, 1372, 2156, 82, 350, '#fff4e5', 'right');
    ctx.fillStyle = '#ea938477';
    ctx.fillRect(68, 2221, 1304, 3);
    text('№ 5525–' + serial, 68, 2323, 49, 680);
    text('NOT VALID FOR ENTRY', 1372, 2323, 38, 610, gold, 'right');
    return canvas;
  }

  function resetExport() {
    clearTimeout(timer);
    revision++;
    file = null;
    save.removeAttribute('href');
    save.setAttribute('aria-disabled', 'true');
    share.disabled = true;
  }

  function render() {
    resetExport();
    const current = revision;
    const fan = name.value.trim();
    status.textContent = loading;
    // Encode before the Share tap so native sharing keeps its user gesture.
    timer = setTimeout(async () => {
      try {
        await poster.decode();
        if (revision !== current) return;
        const canvas = draw(fan);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .95));
        canvas.width = 0;
        if (revision !== current) return;
        if (!blob) throw new Error('JPEG unavailable');
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(blob);
        preview.alt = [title, fan || 'MAYDAY FAN', seat, serial, '31 Dec 2026'].join(', ');
        preview.src = url;
        preview.hidden = false;
        status.textContent = fan ? hint : prompt;
        if (!fan) return;
        save.href = url;
        save.removeAttribute('aria-disabled');
        file = new File([blob], save.download, {type: blob.type});
        share.hidden = !(navigator.share && navigator.canShare?.({files: [file]}));
        share.disabled = false;
      } catch {
        if (current === revision) status.textContent = error;
      }
    }, 180);
  }

  open.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
    poster = new Image();
    poster.src = './ticket.JPG';
    render();
  });
  name.addEventListener('input', render);
  name.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) name.blur();
  });
  close.onclick = () => dialog.close();
  dialog.addEventListener('close', () => {    if (dialog.open) return; // A queued close event can arrive after reopening.
    resetExport();
    preview.hidden = true;
    preview.removeAttribute('src');
    if (url) URL.revokeObjectURL(url);
    url = poster = null;
  });
  share.onclick = async () => {
    try {
      await navigator.share({files: [file], title});
    } catch (e) {
      if (e.name !== 'AbortError') status.textContent = failed;
    }
  };
})();
