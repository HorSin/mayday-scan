// Resolve the browser's preferred languages in order, including Chinese script variants.
const translations = {
  "en": {
    "nativeName": "English",
    "shortName": "EN",
    "languageLabel": "Language",
    "automatic": "Follow phone language",
    "back": "Back to first page",
    "swipe": "Swipe to browse",
    "mute": "Mute",
    "unmute": "Unmute",
    "expand": "Expand video",
    "collapse": "Return to AR",
    "wide": "Wide",
    "standard": "Standard",
    "lens": "Rear camera",
    "tryLens": "Choose a rear camera to try as the wide lens.",
    "noWide": "This browser offers no 0.6× setting or separate wide lens.",
    "failed": "Could not switch cameras.",
    "restart": "Camera stopped. Reload to restart.",
    "instructions": "Allow camera access, then scan your Mayday photo to play eight concert clips.",
    "start": "Start AR Experience",
    "scanning": "Looking for the image…",
    "scanInstruction": "Line up your Mayday photo",
    "lost": "Point your camera at the image",
    "permissionDenied": "Camera access was denied. Please enable camera permissions in your browser settings and try again.",
    "retry": "Try Again",
    "startCamera": "Start Camera",
    "scanClips": "Scan your Mayday photo and swipe through eight concert clips.",
    "sticks": "Light sticks",
    "zoom": "Camera zoom",
    "unsupported": "Camera unavailable. Open this page in Safari or Chrome.",
    "arError": "AR could not start. Reload this page.",
    "loading": "Loading AR…",
    "slow": "If scanning does not start, reload this page.",
    "concert": "CONCERT",
    "pass": "CONCERT PASS",
    "souvenir": "FAN SOUVENIR",
    "fan": "MAYDAY FAN",
    "disclaimer": "NOT VALID FOR ENTRY",
    "ticket": {
      "get": "Get My Ticket",
      "title": "My Concert Ticket",
      "exit": "Close",
      "label": "Name on ticket",
      "placeholder": "Your name",
      "download": "Save Ticket",
      "send": "Share",
      "loading": "Creating your ticket…",
      "prompt": "Enter a name to save your ticket.",
      "hint": "You can also press and hold the ticket to save it.",
      "error": "Close and reopen the ticket to retry.",
      "failed": "Sharing failed. Try Save Ticket."
    }
  },
  "zh": {
    "nativeName": "简体中文",
    "shortName": "简中",
    "languageLabel": "语言",
    "automatic": "跟随手机语言",
    "back": "返回首页",
    "swipe": "左右滑动切换",
    "mute": "静音",
    "unmute": "开启声音",
    "expand": "放大视频",
    "collapse": "返回 AR",
    "wide": "广角",
    "standard": "标准",
    "lens": "后置摄像头",
    "tryLens": "请选择一个后置摄像头试用广角。",
    "noWide": "浏览器未提供 0.6× 或独立广角镜头。",
    "failed": "无法切换摄像头。",
    "restart": "摄像头已停止，请刷新页面。",
    "instructions": "允许使用摄像头后，扫描五月天照片，观看八段演唱会视频。",
    "start": "开启 AR 体验",
    "scanning": "正在寻找图片…",
    "scanInstruction": "请对准五月天照片",
    "lost": "请将摄像头对准图片",
    "permissionDenied": "摄像头访问被拒绝。请在浏览器设置中启用摄像头权限后重试。",
    "retry": "重试",
    "startCamera": "启动摄像头",
    "scanClips": "扫描五月天照片，左右滑动浏览八段演唱会视频。",
    "sticks": "荧光棒",
    "zoom": "相机变焦",
    "unsupported": "无法使用摄像头，请用 Safari 或 Chrome 打开。",
    "arError": "无法启动 AR，请刷新页面。",
    "loading": "正在加载 AR…",
    "slow": "若未开始扫描，请刷新页面。",
    "concert": "演唱会",
    "pass": "演唱会通行证",
    "souvenir": "歌迷纪念票",
    "fan": "五迷",
    "disclaimer": "仅供纪念，不可入场",
    "ticket": {
      "get": "领取我的纪念票",
      "title": "我的演唱会纪念票",
      "exit": "关闭",
      "label": "票面姓名",
      "placeholder": "你的名字",
      "download": "保存纪念票",
      "send": "分享",
      "loading": "正在制作纪念票…",
      "prompt": "输入姓名即可保存纪念票。",
      "hint": "也可以长按票面保存图片。",
      "error": "请关闭纪念票并重新打开。",
      "failed": "分享失败，请尝试保存纪念票。"
    }
  },
  "es": {
    "nativeName": "Español",
    "shortName": "ES",
    "languageLabel": "Idioma",
    "automatic": "Usar el idioma del teléfono",
    "back": "Volver al inicio",
    "swipe": "Desliza para ver",
    "mute": "Silenciar",
    "unmute": "Activar sonido",
    "expand": "Ampliar video",
    "collapse": "Volver a AR",
    "wide": "Gran angular",
    "standard": "Normal",
    "lens": "Cámara trasera",
    "tryLens": "Elige una cámara trasera para probar el gran angular.",
    "noWide": "El navegador no ofrece 0.6× ni otro gran angular.",
    "failed": "No se pudo cambiar de cámara.",
    "restart": "Cámara detenida. Recarga la página.",
    "instructions": "Permite el acceso a la cámara y escanea tu foto de Mayday para ver ocho videos del concierto.",
    "start": "Iniciar experiencia AR",
    "scanning": "Buscando la imagen…",
    "scanInstruction": "Encuadra tu foto de Mayday",
    "lost": "Apunta la cámara hacia la imagen",
    "permissionDenied": "Se denegó el acceso a la cámara. Habilita los permisos de la cámara en la configuración de tu navegador e inténtalo de nuevo.",
    "retry": "Reintentar",
    "startCamera": "Iniciar cámara",
    "scanClips": "Escanea tu foto de Mayday y desliza para ver ocho videos del concierto.",
    "sticks": "Barras de luz",
    "zoom": "Zoom de cámara",
    "unsupported": "Cámara no disponible. Abre esta página en Safari o Chrome.",
    "arError": "No se pudo iniciar AR. Recarga la página.",
    "loading": "Cargando AR…",
    "slow": "Si el escaneo no comienza, recarga la página.",
    "concert": "CONCIERTO",
    "pass": "PASE DE CONCIERTO",
    "souvenir": "RECUERDO",
    "fan": "FAN DE MAYDAY",
    "disclaimer": "NO VÁLIDO PARA ENTRAR",
    "ticket": {
      "get": "Obtener mi entrada",
      "title": "Mi entrada de recuerdo",
      "exit": "Cerrar",
      "label": "Nombre en la entrada",
      "placeholder": "Tu nombre",
      "download": "Guardar entrada",
      "send": "Compartir",
      "loading": "Creando tu entrada…",
      "prompt": "Escribe tu nombre para guardar la entrada.",
      "hint": "También puedes mantener pulsada la imagen para guardarla.",
      "error": "Cierra y vuelve a abrir la entrada.",
      "failed": "No se pudo compartir. Intenta guardar la entrada."
    }
  },
  "zh-Hant": {
    "nativeName": "繁體中文",
    "shortName": "繁中",
    "languageLabel": "語言",
    "automatic": "跟隨手機語言",
    "back": "返回首頁",
    "swipe": "左右滑動切換",
    "mute": "靜音",
    "unmute": "開啟聲音",
    "expand": "放大影片",
    "collapse": "返回 AR",
    "wide": "廣角",
    "standard": "標準",
    "lens": "後置鏡頭",
    "tryLens": "請選擇一個後置鏡頭試用廣角。",
    "noWide": "瀏覽器未提供 0.6× 或獨立廣角鏡頭。",
    "failed": "無法切換鏡頭。",
    "restart": "相機已停止，請重新整理頁面。",
    "instructions": "允許使用相機後，掃描五月天照片，觀看八段演唱會影片。",
    "start": "開啟 AR 體驗",
    "scanning": "正在尋找圖片…",
    "scanInstruction": "請對準五月天照片",
    "lost": "請將相機對準圖片",
    "permissionDenied": "無法使用相機。請在瀏覽器設定中允許相機權限後再試。",
    "retry": "重試",
    "startCamera": "啟動相機",
    "scanClips": "掃描五月天照片，左右滑動瀏覽八段演唱會影片。",
    "sticks": "螢光棒",
    "zoom": "相機變焦",
    "unsupported": "無法使用相機，請用 Safari 或 Chrome 開啟。",
    "arError": "無法啟動 AR，請重新整理頁面。",
    "loading": "正在載入 AR…",
    "slow": "若未開始掃描，請重新整理頁面。",
    "concert": "演唱會",
    "pass": "演唱會通行證",
    "souvenir": "歌迷紀念票",
    "fan": "五迷",
    "disclaimer": "僅供紀念，不可入場",
    "ticket": {
      "get": "領取我的紀念票",
      "title": "我的演唱會紀念票",
      "exit": "關閉",
      "label": "票面姓名",
      "placeholder": "你的名字",
      "download": "儲存紀念票",
      "send": "分享",
      "loading": "正在製作紀念票…",
      "prompt": "輸入姓名即可儲存紀念票。",
      "hint": "也可以長按票面儲存圖片。",
      "error": "請關閉紀念票後重新開啟。",
      "failed": "分享失敗，請嘗試儲存紀念票。"
    }
  },
  "ms": {
    "nativeName": "Bahasa Melayu",
    "shortName": "MS",
    "languageLabel": "Bahasa",
    "automatic": "Ikut bahasa telefon",
    "back": "Kembali ke halaman utama",
    "swipe": "Leret untuk lihat",
    "mute": "Senyapkan",
    "unmute": "Hidupkan bunyi",
    "expand": "Besarkan video",
    "collapse": "Kembali ke AR",
    "wide": "Lebar",
    "standard": "Biasa",
    "lens": "Kamera belakang",
    "tryLens": "Pilih kamera belakang untuk mencuba kanta lebar.",
    "noWide": "Pelayar ini tidak menyediakan zum 0.6× atau kanta lebar berasingan.",
    "failed": "Tidak dapat menukar kamera.",
    "restart": "Kamera terhenti. Muat semula halaman.",
    "instructions": "Benarkan akses kamera dan imbas foto Mayday untuk menonton lapan klip konsert.",
    "start": "Mulakan AR",
    "scanning": "Mencari imej…",
    "scanInstruction": "Halakan kamera ke foto Mayday",
    "lost": "Halakan kamera ke imej",
    "permissionDenied": "Benarkan akses kamera dalam tetapan pelayar dan cuba lagi.",
    "retry": "Cuba lagi",
    "startCamera": "Buka kamera",
    "scanClips": "Imbas foto Mayday dan leret untuk menonton lapan klip konsert.",
    "sticks": "Batang cahaya",
    "zoom": "Zum kamera",
    "unsupported": "Kamera tidak tersedia. Buka halaman ini dalam Safari atau Chrome.",
    "arError": "AR gagal dimulakan. Muat semula halaman.",
    "loading": "Memuatkan AR…",
    "slow": "Muat semula halaman jika imbasan tidak bermula.",
    "concert": "KONSERT",
    "pass": "PAS KONSERT",
    "souvenir": "KENANGAN PEMINAT",
    "fan": "PEMINAT MAYDAY",
    "disclaimer": "BUKAN TIKET MASUK",
    "ticket": {
      "get": "Dapatkan tiket saya",
      "title": "Tiket konsert saya",
      "exit": "Tutup",
      "label": "Nama pada tiket",
      "placeholder": "Nama anda",
      "download": "Simpan tiket",
      "send": "Kongsi",
      "loading": "Sedang menjana tiket…",
      "prompt": "Masukkan nama untuk menyimpan tiket.",
      "hint": "Anda juga boleh tekan lama pada tiket untuk menyimpannya.",
      "error": "Tutup dan buka semula tiket untuk mencuba lagi.",
      "failed": "Gagal berkongsi. Cuba simpan tiket."
    }
  },
  "ja": {
    "nativeName": "日本語",
    "shortName": "日本語",
    "languageLabel": "言語",
    "automatic": "端末の言語に合わせる",
    "back": "最初の画面に戻る",
    "swipe": "スワイプで切替",
    "mute": "ミュート",
    "unmute": "音声をオン",
    "expand": "動画を拡大",
    "collapse": "ARに戻る",
    "wide": "広角",
    "standard": "標準",
    "lens": "背面カメラ",
    "tryLens": "広角で試す背面カメラを選んでください。",
    "noWide": "このブラウザでは0.6倍ズームや広角レンズを選べません。",
    "failed": "カメラを切り替えられませんでした。",
    "restart": "カメラが停止しました。ページを再読み込みしてください。",
    "instructions": "カメラの使用を許可して五月天の写真をスキャンすると、8本のライブ映像を楽しめます。",
    "start": "ARを始める",
    "scanning": "写真を探しています…",
    "scanInstruction": "五月天の写真を枠に合わせてください",
    "lost": "写真にカメラを向けてください",
    "permissionDenied": "ブラウザの設定でカメラの使用を許可してから、もう一度お試しください。",
    "retry": "再試行",
    "startCamera": "カメラを起動",
    "scanClips": "五月天の写真をスキャンして、左右にスワイプすると8本のライブ映像を楽しめます。",
    "sticks": "ペンライト",
    "zoom": "カメラのズーム",
    "unsupported": "カメラを使用できません。SafariまたはChromeで開いてください。",
    "arError": "ARを起動できません。ページを再読み込みしてください。",
    "loading": "ARを読み込み中…",
    "slow": "スキャンが始まらない場合はページを再読み込みしてください。",
    "concert": "コンサート",
    "pass": "ライブパス",
    "souvenir": "記念チケット",
    "fan": "五月天ファン",
    "disclaimer": "入場には使えません",
    "ticket": {
      "get": "記念チケットを作る",
      "title": "マイチケット",
      "exit": "閉じる",
      "label": "チケットに表示する名前",
      "placeholder": "お名前",
      "download": "チケットを保存",
      "send": "共有",
      "loading": "チケットを作成中…",
      "prompt": "名前を入力するとチケットを保存できます。",
      "hint": "画像を長押しして保存することもできます。",
      "error": "チケットを閉じてもう一度開いてください。",
      "failed": "共有できませんでした。チケットの保存をお試しください。"
    }
  },
  "ko": {
    "nativeName": "한국어",
    "shortName": "한국어",
    "languageLabel": "언어",
    "automatic": "휴대전화 언어 사용",
    "back": "첫 화면으로 돌아가기",
    "swipe": "좌우로 넘기기",
    "mute": "음소거",
    "unmute": "소리 켜기",
    "expand": "영상 확대",
    "collapse": "AR로 돌아가기",
    "wide": "광각",
    "standard": "표준",
    "lens": "후면 카메라",
    "tryLens": "광각으로 사용할 후면 카메라를 선택하세요.",
    "noWide": "이 브라우저에서는 0.6배 줌이나 별도 광각 렌즈를 사용할 수 없습니다.",
    "failed": "카메라를 전환할 수 없습니다.",
    "restart": "카메라가 멈췄습니다. 페이지를 새로고침하세요.",
    "instructions": "카메라 사용을 허용하고 메이데이 사진을 스캔하면 콘서트 영상 8개를 볼 수 있어요.",
    "start": "AR 시작",
    "scanning": "사진을 찾는 중…",
    "scanInstruction": "메이데이 사진을 프레임에 맞춰 주세요",
    "lost": "카메라를 사진에 비춰 주세요",
    "permissionDenied": "브라우저 설정에서 카메라 사용을 허용한 후 다시 시도하세요.",
    "retry": "다시 시도",
    "startCamera": "카메라 켜기",
    "scanClips": "메이데이 사진을 스캔하고 좌우로 넘기며 콘서트 영상 8개를 감상하세요.",
    "sticks": "응원봉",
    "zoom": "카메라 줌",
    "unsupported": "카메라를 사용할 수 없습니다. Safari 또는 Chrome에서 열어 주세요.",
    "arError": "AR을 시작할 수 없습니다. 페이지를 새로고침하세요.",
    "loading": "AR 불러오는 중…",
    "slow": "스캔이 시작되지 않으면 페이지를 새로고침하세요.",
    "concert": "콘서트",
    "pass": "콘서트 패스",
    "souvenir": "기념 티켓",
    "fan": "메이데이 팬",
    "disclaimer": "입장용이 아닙니다",
    "ticket": {
      "get": "기념 티켓 만들기",
      "title": "나의 콘서트 티켓",
      "exit": "닫기",
      "label": "티켓에 표시할 이름",
      "placeholder": "이름",
      "download": "티켓 저장",
      "send": "공유",
      "loading": "티켓을 만드는 중…",
      "prompt": "이름을 입력하면 티켓을 저장할 수 있어요.",
      "hint": "이미지를 길게 눌러 저장할 수도 있어요.",
      "error": "티켓을 닫고 다시 열어 주세요.",
      "failed": "공유할 수 없습니다. 티켓을 저장해 보세요."
    }
  }
};

function preferredLanguage() {
  for (const tag of [...(navigator.languages || []), navigator.language]) {
    if (!tag) continue;
    const locale = tag.toLowerCase().replaceAll('_', '-');
    const language = locale.split('-')[0];
    if (language === 'zh') {
      if (/^zh-hans\b/.test(locale)) return 'zh';
      return /^zh-(hant|tw|hk|mo)\b/.test(locale) ? 'zh-Hant' : 'zh';
    }
    if (Object.hasOwn(translations, language)) return language;
  }
  return 'en';
}


// Both editions share the same preference on this origin.
const languageKey = 'mayday.concert.language';
let manualLanguage;
try { manualLanguage = localStorage.getItem(languageKey); } catch {}
if (!Object.hasOwn(translations, manualLanguage)) manualLanguage = '';
let language = manualLanguage || preferredLanguage();
let t = translations[language];
document.documentElement.lang = language === 'zh' ? 'zh-Hans' : language;

document.addEventListener('DOMContentLoaded', () => {
  const picker = document.getElementById('language-picker');
  const badge = document.getElementById('current-language');
  const automatic = new Option();
  picker.add(automatic);
  for (const [code, entry] of Object.entries(translations)) {
    const option = new Option(entry.nativeName, code);
    option.lang = code === 'zh' ? 'zh-Hans' : code;
    picker.add(option);
  }

  function refresh() {
    language = manualLanguage || preferredLanguage();
    t = translations[language];
    document.documentElement.lang = language === 'zh' ? 'zh-Hans' : language;
    automatic.value = '';
    automatic.textContent = t.automatic + ' (' + translations[preferredLanguage()].nativeName + ')';
    picker.value = manualLanguage;
    picker.setAttribute('aria-label', t.languageLabel);
    badge.textContent = t.shortName;
  }

  refresh();
  picker.addEventListener('change', () => {
    manualLanguage = picker.value;
    try {
      if (manualLanguage) localStorage.setItem(languageKey, manualLanguage);
      else localStorage.removeItem(languageKey);
    } catch {} // Private browsing may only support the current visit.
    refresh();
    document.dispatchEvent(new Event('mayday-language'));
  });
});
