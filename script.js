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

async function renderIOSPosterPNG() {
  const W = 1472;
  const H = Math.round(W * 981 / 736);
  const scale = W / poster.offsetWidth;
  const theme = {
    blue: ['#254b70', '#153657', '#102a49'],
    red: ['#c63c34', '#a82d2b', '#872422'],
    green: ['#376452', '#244c42', '#193a36']
  }[activeTheme] || ['#254b70', '#153657', '#102a49'];
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  parts.push(`<defs>
    <radialGradient id="bg" cx="50%" cy="45%" rx="72%" ry="70%"><stop offset="0" stop-color="${theme[0]}"/><stop offset=".58" stop-color="${theme[1]}"/><stop offset="1" stop-color="${theme[2]}"/></radialGradient>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feOffset dx="4" dy="9"/><feComponentTransfer><feFuncA type="linear" slope=".38"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="photoTone"><feColorMatrix type="saturate" values=".88"/><feComponentTransfer><feFuncR type="linear" slope="1.03"/><feFuncG type="linear" slope="1.03"/><feFuncB type="linear" slope="1.03"/></feComponentTransfer></filter>
  </defs>`);
  parts.push(`<rect width="${W}" height="${H}" fill="url(#bg)"/>`);
  // subtle paper grain
  parts.push(`<rect width="${W}" height="${H}" opacity=".035" filter="url(#grain)"/>`);
  parts.push(`<g fill="#d2c8b2" opacity=".72" font-family="Arial,sans-serif" font-size="18" letter-spacing="3"><text x="${W*.05}" y="${H*.034+20}">THE YEAR IN PICTURES</text><text x="${W*.95}" y="${H*.034+20}" text-anchor="end">NO. 2026 — 12</text></g>`);
  parts.push(`<text x="${W/2}" y="${H*.115}" text-anchor="middle" font-family="Georgia,serif" font-size="92" fill="#f5d76d">★</text>`);
  const sparkles = [[.13,.17,'✳',40,'#f6d45e'],[.87,.22,'✦',30,'#f08a9d'],[.08,.39,'✧',30,'#f08a9d'],[.91,.48,'✦',44,'#f6d45e'],[.16,.65,'✳',26,'#f08a9d'],[.83,.70,'✧',32,'#f08a9d']];
  sparkles.forEach(([x,y,t,size,color]) => parts.push(`<text x="${W*x}" y="${H*y}" text-anchor="middle" font-family="Georgia,serif" font-size="${size*scale}" fill="${color}">${t}</text>`));

  const stageRect = treeStage.getBoundingClientRect();
  const posterRect = poster.getBoundingClientRect();
  const stageX = (stageRect.left - posterRect.left) * scale;
  const stageY = (stageRect.top - posterRect.top) * scale;
  [...treeStage.querySelectorAll('.photo-card')].forEach((card, i) => {
    if (!photos[i]) return;
    const cardStyle = getComputedStyle(card);
    const x = stageX + card.offsetLeft * scale;
    const y = stageY + card.offsetTop * scale;
    const cw = card.offsetWidth * scale;
    const ch = card.offsetHeight * scale;
    const angle = parseFloat(cardStyle.getPropertyValue('--r')) || rotations[i] || 0;
    const frame = card.querySelector('.photo-image');
    if (!frame) return;
    const fx = frame.offsetLeft * scale;
    const fy = frame.offsetTop * scale;
    const fw = frame.offsetWidth * scale;
    const fh = frame.offsetHeight * scale;
    const id = `photoClip${i}`;
    parts.push(`<defs><clipPath id="${id}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}"/></clipPath></defs>`);
    parts.push(`<g transform="translate(${x+cw/2} ${y+ch/2}) rotate(${angle}) translate(${-cw/2} ${-ch/2})" filter="url(#shadow)">`);
    parts.push(`<rect x="0" y="0" width="${cw}" height="${ch}" fill="#f4efe3" stroke="#fff" stroke-width="2"/>`);
    parts.push(`<g clip-path="url(#${id})"><image x="${fx}" y="${fy}" width="${fw}" height="${fh}" xlink:href="${photos[i].src}" preserveAspectRatio="xMidYMid slice" filter="url(#photoTone)"/></g>`);
    parts.push(`<text x="${7*scale}" y="${ch-4*scale}" font-family="Georgia,serif" font-size="${Math.max(10,8*scale)}" fill="#5e554a">MEMORY · ${String(i+1).padStart(2,'0')}</text>`);
    parts.push('</g>');
  });

  const subtitle = document.getElementById('posterSub').textContent;
  const titleEl = document.getElementById('posterTitle');
  const titleLines = titleEl.innerText.split(/\n+/).filter(Boolean);
  const titleSize = 128;
  const titleY = H*.855;
  parts.push(`<text x="${W/2}" y="${H*.785}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="30" letter-spacing="1" fill="#f1a093">${xmlEscape(subtitle)}</text>`);
  titleLines.forEach((line, index) => parts.push(`<text x="${W/2}" y="${titleY + index*titleSize*.82}" text-anchor="middle" font-family="Georgia,serif" font-size="${titleSize}" letter-spacing="-3" fill="#f18c7e" stroke="#7c2e36" stroke-width="1" paint-order="stroke" >${xmlEscape(line)}</text>`));
  parts.push(`<g fill="#f0e7d4" font-family="Arial,sans-serif" font-size="20" letter-spacing="2"><text x="${W*.1}" y="${H*.93}">✳ ${xmlEscape(document.getElementById('posterDate').textContent)}</text><text x="${W*.9}" y="${H*.93}" text-anchor="end">Little Archive</text></g>`);
  parts.push(`<text x="${W/2}" y="${H*.978}" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" letter-spacing="4" fill="#d4d1c4" opacity=".7">@hee_archive_</text>`);
  parts.push('</svg>');

  const svgBlob = new Blob([parts.join('')], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  try {
    const image = new Image();
    image.src = svgUrl;
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('아이폰용 포스터 이미지를 불러오지 못했어요.'));
    });
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('PNG 렌더링용 캔버스를 만들지 못했어요.');
    ctx.drawImage(image, 0, 0, W, H);
    const dataUrl = canvas.toDataURL('image/png');
    if (!dataUrl || dataUrl === 'data:,') throw new Error('PNG 이미지 생성에 실패했어요.');
    const binary = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: 'image/png' });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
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

    // 아이폰은 DOM 캡처(html2canvas)를 사용하지 않고 별도 렌더러로 PNG를 생성합니다.
    if (isIOSDevice()) {
      const iosBlob = await renderIOSPosterPNG();
      openSaveModal(iosBlob);
      return;
    }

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
        text: 'My Christmas Memories'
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