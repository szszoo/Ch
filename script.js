const MAX_PHOTOS = 15;

const photoInput = document.getElementById('photoInput');
const treeStage = document.getElementById('treeStage');
const thumbList = document.getElementById('thumbList');
const photoCount = document.getElementById('photoCount');
const poster = document.getElementById('poster');

let photos = [];
let activeTheme = 'blue';

// ========================================
// 사진 슬롯 위치
// [가로 중심 위치, 세로 위치, 사진 너비]
// ========================================

const slots = [
  [50, 0, 21],
  [40, 17, 20],
  [60, 17, 20],
  [30, 34, 19.5],
  [50, 34, 19.5],
  [70, 34, 19.5],
  [21, 51, 19],
  [40.3, 51, 19],
  [59.7, 51, 19],
  [79, 51, 19],
  [11.5, 68, 18.5],
  [30.75, 68, 18.5],
  [50, 68, 18.5],
  [69.25, 68, 18.5],
  [88.5, 68, 18.5]
];

const rotations = [
  -3, 3, -3, -4, 2, 4, 3, -2, 2, -3, -4, 2, -2, 3, -3
];

// ========================================
// 사진 추가
// ========================================

photoInput.addEventListener('change', async (event) => {
  const files = [...event.target.files].filter(file =>
    file.type.startsWith('image/')
  );

  const room = MAX_PHOTOS - photos.length;

  if (room <= 0) {
    alert('사진은 최대 15장까지 추가할 수 있어요.');
    photoInput.value = '';
    return;
  }

  if (files.length > room) {
    alert(`사진은 최대 15장까지 추가할 수 있어요. ${room}장만 추가됩니다.`);
  }

  const selectedFiles = files.slice(0, room);

  try {
    const loadedPhotos = await Promise.all(
      selectedFiles.map(file => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();

          reader.onload = () => {
            resolve({
              src: reader.result,
              name: file.name
            });
          };

          reader.onerror = () => {
            reject(new Error(`${file.name} 파일을 읽지 못했어요.`));
          };

          reader.readAsDataURL(file);
        });
      })
    );

    photos.push(...loadedPhotos);
    render();

  } catch (error) {
    console.error(error);
    alert(error.message);

  } finally {
    photoInput.value = '';
  }
});

// ========================================
// 트리 렌더링
// ========================================

function render() {
  treeStage.innerHTML = '';

  for (let i = 0; i < MAX_PHOTOS; i++) {
    const [x, y, width] = slots[i];

    const card = document.createElement('div');

    card.className = `photo-card${photos[i] ? '' : ' empty'}`;

    card.style.setProperty('--x', `${x - width / 2}%`);
    card.style.setProperty('--y', `${y}%`);
    card.style.setProperty('--w', `${width}%`);
    card.style.setProperty('--r', `${rotations[i]}deg`);

    card.dataset.index = i;

    if (photos[i]) {
      const imageFrame = document.createElement('div');

      imageFrame.className = 'photo-image';
      imageFrame.dataset.index = i;

      const img = document.createElement('img');

      img.src = photos[i].src;
      img.alt = photos[i].name || `추억 사진 ${i + 1}`;

      imageFrame.appendChild(img);

      const number = document.createElement('span');

      number.className = 'card-number';
      number.textContent =
        `MEMORY · ${String(i + 1).padStart(2, '0')}`;

      card.append(imageFrame, number);

      enableDrag(card);
    }

    treeStage.append(card);
  }

  photoCount.textContent = photos.length;

  renderThumbs();
}

// ========================================
// 사진 썸네일
// ========================================

function renderThumbs() {
  thumbList.innerHTML = '';

  if (!photos.length) {
    thumbList.innerHTML =
      '<p class="empty-thumb">아직 추가된 사진이 없어요.</p>';

    return;
  }

  photos.forEach((photo, index) => {
    const item = document.createElement('div');

    item.className = 'thumb';

    const img = document.createElement('img');

    img.src = photo.src;
    img.alt = `사진 ${index + 1}`;

    const remove = document.createElement('button');

    remove.type = 'button';
    remove.textContent = '×';

    remove.setAttribute(
      'aria-label',
      `${index + 1}번 사진 삭제`
    );

    remove.addEventListener('click', () => {
      photos.splice(index, 1);
      render();
    });

    item.append(img, remove);

    thumbList.append(item);
  });
}

// ========================================
// 사진 드래그 이동
// ========================================

function enableDrag(card) {
  let startX = 0;
  let startY = 0;

  let initialLeft = 0;
  let initialTop = 0;

  card.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;

    event.preventDefault();

    const stageRect = treeStage.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();

    startX = event.clientX;
    startY = event.clientY;

    initialLeft = cardRect.left - stageRect.left;
    initialTop = cardRect.top - stageRect.top;

    card.classList.add('dragging');

    card.setPointerCapture(event.pointerId);

    const move = (e) => {
      const left = Math.max(
        -cardRect.width * 0.2,
        Math.min(
          stageRect.width - cardRect.width * 0.8,
          initialLeft + e.clientX - startX
        )
      );

      const top = Math.max(
        0,
        Math.min(
          stageRect.height - cardRect.height * 0.45,
          initialTop + e.clientY - startY
        )
      );

      card.style.left =
        `${left / stageRect.width * 100}%`;

      card.style.top =
        `${top / stageRect.height * 100}%`;
    };

    const up = () => {
      card.classList.remove('dragging');

      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerup', up);
      card.removeEventListener('pointercancel', up);
    };

    card.addEventListener('pointermove', move);
    card.addEventListener('pointerup', up);
    card.addEventListener('pointercancel', up);
  });
}

// ========================================
// HTML 특수문자 처리
// ========================================

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

// ========================================
// 제목 줄바꿈
// ========================================

function splitTitle(value) {
  const words = value.trim().split(/\s+/).filter(Boolean);

  if (words.length < 2) {
    return escapeHtml(value);
  }

  if (words.length === 2) {
    return `${escapeHtml(words[0])}<br>${escapeHtml(words[1])}`;
  }

  const midpoint = Math.ceil(words.length / 2);

  return `${escapeHtml(words.slice(0, midpoint).join(' '))}<br>${escapeHtml(words.slice(midpoint).join(' '))}`;
}

// ========================================
// 텍스트 편집
// ========================================

document.getElementById('titleInput').addEventListener('input', e => {
  document.getElementById('posterTitle').innerHTML =
    splitTitle(e.target.value || 'Christmas Memories');
});

document.getElementById('subInput').addEventListener('input', e => {
  document.getElementById('posterSub').textContent = e.target.value;
});

document.getElementById('dateInput').addEventListener('input', e => {
  document.getElementById('posterDate').textContent = e.target.value;
});

// ========================================
// 배경 테마 변경
// ========================================

document.querySelectorAll('.theme-dot').forEach(button => {
  button.addEventListener('click', () => {
    activeTheme = button.dataset.theme;

    poster.className = `poster theme-${activeTheme}`;

    document.querySelectorAll('.theme-dot').forEach(dot => {
      dot.classList.toggle('active', dot === button);
    });
  });
});

// ========================================
// 초기화
// 초기화 버튼이 HTML에 있을 때만 실행
// ========================================

const resetButton = document.getElementById('resetButton');

if (resetButton) {
  resetButton.addEventListener('click', () => {
    if (!confirm('추가한 사진과 문구를 모두 초기화할까요?')) {
      return;
    }

    photos = [];

    document.getElementById('titleInput').value =
      'Christmas Memories';

    document.getElementById('subInput').value =
      'little moments, big memories';

    document.getElementById('dateInput').value =
      'DECEMBER · 2026';

    document.getElementById('posterTitle').innerHTML =
      'Christmas<br>Memories';

    document.getElementById('posterSub').textContent =
      'little moments, big memories';

    document.getElementById('posterDate').textContent =
      'DECEMBER · 2026';

    activeTheme = 'blue';
    poster.className = 'poster theme-blue';

    document.querySelectorAll('.theme-dot').forEach(dot => {
      dot.classList.toggle(
        'active',
        dot.dataset.theme === 'blue'
      );
    });

    render();
  });
}

// ========================================
// 이미지 로딩 대기
// ========================================

async function waitForImages(container) {
  const images = [...container.querySelectorAll('img')];

  await Promise.all(
    images.map(async img => {
      if (img.complete && img.naturalWidth > 0) {
        return;
      }

      try {
        await img.decode();
      } catch (error) {
        if (!img.complete || img.naturalWidth === 0) {
          throw new Error('일부 사진을 불러오지 못했어요.');
        }
      }
    })
  );
}

// ========================================
// 사진 크롭 및 저장용 데이터 생성
// ========================================

function createCroppedPhotoData(img, targetRatio = 1) {
  if (!img.complete || !img.naturalWidth || !img.naturalHeight) {
    throw new Error('사진을 불러오지 못했어요. 다시 시도해주세요.');
  }

  const sourceWidth = img.naturalWidth;
  const sourceHeight = img.naturalHeight;
  const sourceRatio = sourceWidth / sourceHeight;

  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;

  // object-fit: cover와 동일한 중앙 크롭
  if (sourceRatio > targetRatio) {
    sw = sourceHeight * targetRatio;
    sx = (sourceWidth - sw) / 2;
  } else if (sourceRatio < targetRatio) {
    sh = sourceWidth / targetRatio;
    sy = (sourceHeight - sh) / 2;
  }

  const outputWidth = 1200;
  const outputHeight = Math.round(outputWidth / targetRatio);

  const cropCanvas = document.createElement('canvas');

  cropCanvas.width = outputWidth;
  cropCanvas.height = outputHeight;

  const context = cropCanvas.getContext('2d');

  if (!context) {
    throw new Error('사진 저장용 캔버스를 만들지 못했어요.');
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';

  context.drawImage(
    img,
    sx, sy, sw, sh,
    0, 0, outputWidth, outputHeight
  );

  return cropCanvas.toDataURL('image/png');
}


// ========================================
// iOS 전용 PNG 렌더러
// html2canvas의 DOM 캡처를 거치지 않고, 업로드된 data URL 사진으로
// 독립 SVG를 구성한 뒤 PNG로 변환합니다.
// ========================================
function xmlEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  }[ch]));
}

function drawIOSStar(ctx, x, y, outerRadius, innerRadius, points = 5, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = rotation + (Math.PI * i) / points;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawIOSSparkle(ctx, x, y, size, color, type = 'four') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';

  if (type === 'eight') {
    // ✳︎ 느낌의 8갈래 반짝임을 폰트 글리프 대신 벡터로 표현
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = -Math.PI / 2 + (Math.PI * i) / 8;
      const radius = i % 2 === 0 ? size : size * 0.19;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = '#fff1c7';
    ctx.fill();
  } else {
    // ✦ / ✧ 느낌의 네 갈래 별
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.12, -size * 0.12, size, 0);
    ctx.quadraticCurveTo(size * 0.12, size * 0.12, 0, size);
    ctx.quadraticCurveTo(-size * 0.12, size * 0.12, -size, 0);
    ctx.quadraticCurveTo(-size * 0.12, -size * 0.12, 0, -size);
    ctx.closePath();
    if (type === 'outline') {
      ctx.lineWidth = Math.max(1, size * 0.12);
      ctx.stroke();
    } else {
      ctx.fill();
    }
  }
  ctx.restore();
}

async function renderIOSPosterPNG() {
  // iOS 캔버스에서 사용할 웹폰트가 실제로 준비된 뒤 텍스트를 그립니다.
  if (document.fonts) {
    await Promise.all([
      document.fonts.load('normal 24px \"DM Serif Display\"'),
      document.fonts.load('normal 18px \"Jua\"')
    ]);
    await document.fonts.ready;
  }

  // SVG/외부 리소스를 거치지 않고, FileReader로 읽어 둔 사진 data URL을
  // 깨끗한 캔버스에 직접 그립니다. 이 경로는 html2canvas와 분리되어 있습니다.
  const W = 1472;
  const H = Math.round(W * 981 / 736);
  const scale = W / poster.getBoundingClientRect().width;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('PNG 렌더링용 캔버스를 만들지 못했어요.');

  const themes = {
    blue: ['#254b70', '#153657', '#102a49'],
    red: ['#c63c34', '#a82d2b', '#872422'],
    green: ['#376452', '#244c42', '#193a36']
  };
  const colors = themes[activeTheme] || themes.blue;
  const bg = ctx.createRadialGradient(W * .5, H * .45, 0, W * .5, H * .45, W * .78);
  bg.addColorStop(0, colors[0]);
  bg.addColorStop(.62, colors[1]);
  bg.addColorStop(1, colors[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const posterRect = poster.getBoundingClientRect();
  const stageRect = treeStage.getBoundingClientRect();
  const stageX = (stageRect.left - posterRect.left) * scale;
  const stageY = (stageRect.top - posterRect.top) * scale;

  // 사진 프레임과 사진: 모든 이미지가 사용자가 업로드한 data URL인지 확인
  const cards = [...treeStage.querySelectorAll('.photo-card')];
  for (const card of cards) {
    const index = Number(card.dataset.index);
    const photo = photos[index];
    if (!photo) continue;
    if (typeof photo.src !== 'string' || !photo.src.startsWith('data:image/')) {
      throw new Error('사진 원본을 안전하게 불러오지 못했어요. 사진을 다시 추가해주세요.');
    }
    const img = new Image();
    img.src = photo.src;
    try {
      if (img.decode) await img.decode();
      else await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
    } catch (_) {
      throw new Error('사진을 불러오지 못했어요. 사진을 다시 추가해주세요.');
    }

    const x = stageX + card.offsetLeft * scale;
    const y = stageY + card.offsetTop * scale;
    const cw = card.offsetWidth * scale;
    const ch = card.offsetHeight * scale;
    const style = getComputedStyle(card);
    const angle = (parseFloat(style.getPropertyValue('--r')) || 0) * Math.PI / 180;
    const padX = parseFloat(style.paddingLeft) * scale;
    const padTop = parseFloat(style.paddingTop) * scale;
    const padBottom = parseFloat(style.paddingBottom) * scale;
    const border = Math.max(1, parseFloat(style.borderLeftWidth) * scale || 1);
    const photoSize = Math.max(1, cw - padX * 2 - border * 2);

    ctx.save();
    ctx.translate(x + cw / 2, y + ch / 2);
    ctx.rotate(angle);
    ctx.translate(-cw / 2, -ch / 2);
    ctx.shadowColor = 'rgba(7,24,39,.40)';
    ctx.shadowBlur = 12 * scale;
    ctx.shadowOffsetX = 2 * scale;
    ctx.shadowOffsetY = 5 * scale;
    ctx.fillStyle = '#f4efe3';
    ctx.fillRect(0, 0, cw, ch);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = border;
    ctx.strokeRect(border / 2, border / 2, cw - border, ch - border);

    const ix = padX + border;
    const iy = padTop + border;
    const iw = Math.min(photoSize, cw - ix - padX - border);
    const ih = iw;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();
    ctx.filter = 'saturate(.88) contrast(1.03)';
    const ratio = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
    const dw = img.naturalWidth * ratio;
    const dh = img.naturalHeight * ratio;
    ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
    ctx.filter = 'none';
    ctx.restore();

    ctx.fillStyle = '#5e554a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `${Math.max(9, 8 * scale)}px 'Jua', sans-serif`;
    ctx.fillText(`MEMORY · ${String(index + 1).padStart(2, '0')}`, 7 * scale, ch - 4 * scale);
    ctx.restore();
  }

  // 장식은 사진을 모두 그린 다음 렌더링해 항상 사진 앞에 표시합니다.
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(210,200,178,.67)';
  ctx.font = `${Math.max(12, 9 * scale)}px 'Jua', sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText('THE YEAR IN PICTURES', W * .05, H * .034);
  ctx.textAlign = 'right';
  ctx.fillText('NO. 2026 — 12', W * .95, H * .034);

  // DOM의 실제 위치를 기준으로 상단 별을 그립니다.
  const topStarEl = poster.querySelector('.top-star');
  if (topStarEl) {
    const r = topStarEl.getBoundingClientRect();
    const x = (r.left - posterRect.left + r.width / 2) * scale;
    const y = (r.top - posterRect.top + r.height / 2) * scale;
    ctx.fillStyle = '#f5d76d';
    ctx.shadowColor = 'rgba(245,215,109,.48)';
    ctx.shadowBlur = 12 * scale;
    drawIOSStar(ctx, x, y, r.width * scale * .48, r.width * scale * .21, 5);
    ctx.shadowBlur = 0;
  }

  // CSS 별 장식을 글꼴 문자 대신 벡터 도형으로 렌더링합니다.
  const sparkleElements = [...poster.querySelectorAll('.sparkle')];
  sparkleElements.forEach((el, index) => {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    const x = (r.left - posterRect.left + r.width / 2) * scale;
    const y = (r.top - posterRect.top + r.height / 2) * scale;
    const color = st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)'
      ? st.backgroundColor : (st.color || '#f08a9d');
    const cls = el.className || '';
    const type = /s1|s5/.test(cls) ? 'eight' : (/s3|s6/.test(cls) ? 'outline' : 'four');
    ctx.shadowColor = color;
    ctx.shadowBlur = 5 * scale;
    drawIOSSparkle(ctx, x, y, Math.max(4, r.width * scale * .48), color, type);
    ctx.shadowBlur = 0;
  });

  // 제목과 서브 문구는 화면에 적용된 CSS 폰트 크기와 위치를 그대로 반영합니다.
  const subtitleEl = document.getElementById('posterSub');
  const titleEl = document.getElementById('posterTitle');
  const subtitleStyle = getComputedStyle(subtitleEl);
  const titleStyle = getComputedStyle(titleEl);
  const subtitleRect = subtitleEl.getBoundingClientRect();
  const titleRect = titleEl.getBoundingClientRect();
  const titleLines = (titleEl.innerText || titleEl.textContent || '').split(/\n+/).filter(Boolean);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = subtitleStyle.color || '#f1a093';
  const subtitleSize = parseFloat(subtitleStyle.fontSize) * scale;
  ctx.font = `${subtitleStyle.fontStyle === 'italic' ? 'italic ' : ''}${subtitleSize}px 'DM Serif Display', serif`;
  const subtitleX = (subtitleRect.left - posterRect.left + subtitleRect.width / 2) * scale;
  const subtitleY = (subtitleRect.bottom - posterRect.top - 2) * scale;
  ctx.fillText(subtitleEl.textContent || '', subtitleX, subtitleY);

  ctx.fillStyle = titleStyle.color || '#f18c7e';
  ctx.strokeStyle = '#7c2e36';
  ctx.lineWidth = Math.max(1, 1.2 * scale);
  const titleSize = parseFloat(titleStyle.fontSize) * scale;
  const titleLineHeight = parseFloat(titleStyle.lineHeight) || parseFloat(titleStyle.fontSize) * .82;
  ctx.font = `${titleSize}px 'DM Serif Display', serif`;
  const titleX = (titleRect.left - posterRect.left + titleRect.width / 2) * scale;
  const titleTop = (titleRect.top - posterRect.top) * scale;
  titleLines.forEach((line, i) => {
    const baseline = titleTop + (i + .78) * titleLineHeight * scale;
    ctx.strokeText(line, titleX, baseline);
    ctx.fillText(line, titleX, baseline);
  });

  // 하단 정보도 실제 DOM 위치를 따라갑니다.
  const bottomEl = poster.querySelector('.poster-bottom');
  if (bottomEl) {
    const bottomRect = bottomEl.getBoundingClientRect();
    const dateEl = poster.querySelector('#posterDate');
    const archiveEl = bottomEl.lastElementChild;
    const bottomStyle = getComputedStyle(bottomEl);
    const bottomSize = parseFloat(bottomStyle.fontSize) * scale;
    ctx.fillStyle = '#f0e7d4';
    ctx.font = `${bottomSize}px 'Jua', sans-serif`;
    ctx.textBaseline = 'alphabetic';
    if (dateEl) {
      const dr = dateEl.getBoundingClientRect();
      ctx.textAlign = 'left';
      ctx.fillText(dateEl.textContent || '', (dr.left - posterRect.left) * scale, (dr.bottom - posterRect.top - 1) * scale);
    }
    if (archiveEl) {
      const ar = archiveEl.getBoundingClientRect();
      ctx.textAlign = 'right';
      ctx.fillText(archiveEl.textContent || 'Little Archive', (ar.right - posterRect.left) * scale, (ar.bottom - posterRect.top - 1) * scale);
    }
  }
  ctx.restore();

  // Safari에서 toBlob이 아닌 data URL 방식으로 PNG를 추출
  let dataUrl;
  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch (error) {
    console.error('iOS canvas export error:', error);
    throw new Error(`아이폰 PNG 변환 실패: ${error.message}`);
  }
  if (!dataUrl || dataUrl === 'data:,') {
    throw new Error('PNG 이미지 생성에 실패했어요. 사진 수를 줄여 다시 시도해주세요.');
  }
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: 'image/png' });
}

// ========================================
// 포스터 이미지 생성 및 저장
// ========================================

const saveButton = document.getElementById('saveButton');
const saveModal = document.getElementById('saveModal');
const savePreview = document.getElementById('savePreview');
const closeSaveModal = document.getElementById('closeSaveModal');
const downloadImageButton = document.getElementById('downloadImageButton');
const shareImageButton = document.getElementById('shareImageButton');
const saveHelp = document.getElementById('saveHelp');
const iosPosterPreview = document.getElementById('iosPosterPreview');

let currentImageBlob = null;
let currentImageUrl = null;

// 아이폰 및 아이패드 판별
function isIOSDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

// 아이폰 전용: 캔버스 변환 없이 포스터 DOM을 팝업에 표시
function openIOSCaptureModal() {
  if (!iosPosterPreview) {
    throw new Error('아이폰 저장 미리보기 영역을 찾지 못했어요. 페이지를 새로고침한 뒤 다시 시도해주세요.');
  }

  const clonedPoster = poster.cloneNode(true);

  // 복제본에서는 드래그 상태를 제거하고 원본 포스터의 표시 크기를 유지
  clonedPoster.id = 'iosPosterClone';
  clonedPoster.querySelectorAll('.photo-card.dragging').forEach(card => {
    card.classList.remove('dragging');
  });

  clonedPoster.style.width = '100%';
  clonedPoster.style.maxWidth = 'none';
  clonedPoster.style.margin = '0';
  clonedPoster.style.transform = 'none';

  iosPosterPreview.replaceChildren(clonedPoster);
  iosPosterPreview.hidden = false;
  savePreview.hidden = true;

  downloadImageButton.hidden = true;
  shareImageButton.hidden = true;

  saveHelp.textContent =
    '화면에 표시된 포스터를 스크린샷으로 촬영한 뒤, 사진 앱에서 포스터 부분만 잘라 저장해주세요.';

  saveModal.classList.add('ios-capture-mode');
  saveModal.hidden = false;
  document.body.classList.add('save-modal-open');
}

// 저장 미리보기 열기
function openSaveModal(blob) {
  if (currentImageUrl) {
    URL.revokeObjectURL(currentImageUrl);
  }

  currentImageBlob = blob;
  currentImageUrl = URL.createObjectURL(blob);

  savePreview.src = currentImageUrl;
  savePreview.hidden = false;

  if (iosPosterPreview) {
    iosPosterPreview.hidden = true;
    iosPosterPreview.replaceChildren();
  }

  saveModal.classList.remove('ios-capture-mode');
  saveModal.hidden = false;

  document.body.classList.add('save-modal-open');

  const isIOS = isIOSDevice();

  if (isIOS) {
    shareImageButton.hidden = false;
    downloadImageButton.hidden = true;

    saveHelp.textContent =
      '아래 공유 버튼을 눌러 ‘이미지 저장’을 선택해주세요. 공유가 지원되지 않으면 이미지를 길게 눌러 저장할 수 있어요.';
  } else {
    shareImageButton.hidden = true;
    downloadImageButton.hidden = false;

    saveHelp.textContent =
      '아래 버튼을 눌러 PNG 이미지를 기기에 저장해주세요.';
  }
}

// 저장 미리보기 닫기
function closeModal() {
  saveModal.hidden = true;

  document.body.classList.remove('save-modal-open');

  savePreview.removeAttribute('src');
  savePreview.hidden = false;

  if (iosPosterPreview) {
    iosPosterPreview.hidden = true;
    iosPosterPreview.replaceChildren();
  }

  saveModal.classList.remove('ios-capture-mode');

  if (currentImageUrl) {
    URL.revokeObjectURL(currentImageUrl);
    currentImageUrl = null;
  }

  currentImageBlob = null;
}

// PC 및 Android PNG 다운로드
function downloadCurrentImage() {
  if (!currentImageBlob || !currentImageUrl) return;

  const link = document.createElement('a');

  link.href = currentImageUrl;
  link.download = 'our-christmas-memories.png';

  document.body.appendChild(link);

  link.click();
  link.remove();
}

// ========================================
// 저장 버튼
// ========================================

saveButton.addEventListener('click', async () => {
  const original = saveButton.innerHTML;

  saveButton.textContent = '이미지 만드는 중…';
  saveButton.disabled = true;

  try {
    // 이미지 로딩 대기
    await waitForImages(poster);

    // 폰트 로딩 대기
    if (document.fonts) {
      await document.fonts.ready;
    }

    // 화면 렌더링 대기
    await new Promise(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });

    // iOS Safari에서는 html2canvas/toBlob 과정에서 SecurityError가 발생할 수 있어
    // 업로드된 로컬 사진을 이용하는 iOS 전용 안전 렌더러를 사용합니다.
    if (isIOSDevice()) {
      const iosBlob = await renderIOSPosterPNG();
      openSaveModal(iosBlob);
      return;
    }

    // PC와 Android는 기존 html2canvas 저장 방식을 그대로 유지합니다.
    if (!window.html2canvas) {
      throw new Error('이미지 저장 라이브러리를 불러오지 못했어요.');
    }

    const posterWidth = poster.offsetWidth;
    const posterHeight = poster.offsetHeight;

    // 사진 프레임 크기 기록
    const photoFrames = [
      ...poster.querySelectorAll('.photo-image')
    ].map(frame => ({
      index: frame.dataset.index,
      width: frame.offsetWidth,
      height: frame.offsetHeight
    }));

    // 포스터 캡처
    const canvas = await html2canvas(poster, {
      // 아이폰은 메모리 부담을 줄이기 위해 배율 2 적용
      scale: isIOSDevice() ? 2 : 3,

      width: posterWidth,
      height: posterHeight,

      useCORS: true,
      allowTaint: false,

      backgroundColor: null,
      logging: false,

      onclone: clonedDoc => {
        const clonedPoster = clonedDoc.getElementById('poster');

        if (clonedPoster) {
          clonedPoster.style.width = `${posterWidth}px`;
          clonedPoster.style.height = `${posterHeight}px`;
        }

        // 사진 프레임 크기 유지
        photoFrames.forEach(frame => {
          const clonedFrame = clonedDoc.querySelector(
            `.photo-image[data-index="${frame.index}"]`
          );

          if (!clonedFrame) return;

          clonedFrame.style.width = `${frame.width}px`;
          clonedFrame.style.height = `${frame.height}px`;
          clonedFrame.style.aspectRatio = 'auto';
          clonedFrame.style.padding = '0';
          clonedFrame.style.position = 'relative';
          clonedFrame.style.overflow = 'hidden';
          clonedFrame.style.boxSizing = 'border-box';

          const clonedImg = clonedFrame.querySelector('img');

          if (clonedImg) {
            clonedImg.style.position = 'absolute';
            clonedImg.style.top = '0';
            clonedImg.style.left = '0';
            clonedImg.style.width = '100%';
            clonedImg.style.height = '100%';
            clonedImg.style.maxWidth = 'none';
            clonedImg.style.objectFit = 'cover';
            clonedImg.style.objectPosition = 'center center';
            clonedImg.style.margin = '0';
            clonedImg.style.padding = '0';
          }
        });

        // 드래그 중인 클래스 제거
        clonedDoc.querySelectorAll('.photo-card.dragging')
          .forEach(card => card.classList.remove('dragging'));

        // 캡처 복제본에서 트리와 장식의 레이어 순서를 명시적으로 고정
        const clonedStage = clonedDoc.getElementById('treeStage');
        if (clonedStage) {
          clonedStage.style.position = 'absolute';
          clonedStage.style.zIndex = '2';
        }

        clonedDoc.querySelectorAll('.photo-card').forEach(card => {
          card.style.zIndex = '2';
        });

        const clonedTopStar = clonedDoc.querySelector('.top-star');
        if (clonedTopStar) {
          clonedTopStar.style.zIndex = '20';
          clonedTopStar.style.position = 'absolute';
        }

        clonedDoc.querySelectorAll('.sparkle').forEach(star => {
          star.style.zIndex = '5';
        });

        const clonedCaption = clonedDoc.querySelector('.poster-caption');
        if (clonedCaption) clonedCaption.style.zIndex = '30';
      }
    });

    // ========================================
    // Canvas → PNG Blob 변환
    // ========================================

    let blob = await new Promise((resolve, reject) => {
      try {
        canvas.toBlob(result => {
          if (!result) return reject(new Error('PNG 변환에 실패했어요.'));
          resolve(result);
        }, 'image/png');
      } catch (error) {
        reject(error);
      }
    });

    if (!blob) {
      throw new Error('이미지 변환에 실패했어요. 다시 시도해주세요.');
    }

    // 저장 미리보기 열기
    openSaveModal(blob);

  } catch (error) {
    console.error('PNG 생성 오류:', error);

    alert(error.message || '이미지 생성에 실패했어요.');

  } finally {
    saveButton.innerHTML = original;
    saveButton.disabled = false;
  }
});

// ========================================
// PC 및 Android 다운로드 버튼
// ========================================

downloadImageButton.addEventListener('click', downloadCurrentImage);

// ========================================
// 아이폰 이미지 공유
// ========================================

shareImageButton.addEventListener('click', async () => {
  if (!currentImageBlob) return;

  try {
    const imageFile = new File(
      [currentImageBlob],
      'our-christmas-memories.png',
      { type: 'image/png' }
    );

    if (
      navigator.share &&
      (!navigator.canShare || navigator.canShare({ files: [imageFile] }))
    ) {
      await navigator.share({
        files: [imageFile],
        title: 'Our Christmas Archive',
      });

    } else {
      saveHelp.textContent =
        '이 브라우저에서는 이미지 공유를 지원하지 않아요. 미리보기 이미지를 길게 눌러 사진 앱에 저장해주세요.';
    }

  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('이미지 공유 오류:', error);

      saveHelp.textContent =
        '공유 창을 열지 못했어요. 미리보기 이미지를 길게 눌러 사진 앱에 저장해주세요.';
    }
  }
});

// ========================================
// 저장 팝업 닫기
// ========================================

closeSaveModal.addEventListener('click', closeModal);

saveModal.addEventListener('click', event => {
  if (event.target === saveModal) {
    closeModal();
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !saveModal.hidden) {
    closeModal();
  }
});

// ========================================
// 최초 실행
// ========================================

render();