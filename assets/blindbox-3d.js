/**
 * 月老事務所｜月老牽線局 3D 線上拆盲盒（CSS 3D 原圖貼盒＋Three.js 實物公仔混合引擎）
 * --------------------------------------------------------------------------
 * 解決本機雙擊開啟（file://）時 Chrome/Edge 封鎖 WebGL 讀取本地 .jpg 導致白盒／白卡的問題。
 * 不論本機雙擊開啟或部署至 Vercel，皆直接呈現：
 *   1. assets/IMG_0677.jpg 六面原圖 3D 立體盲盒（可 360° 拖曳看盒、搖盒聽聲、撕條掀蓋 125°）
 *   2. assets/models/*.js 實物 3D 公仔（修正 sRGB 原木色調，支援四種質感切換）
 *   3. assets/cards/*.jpg 3D 立體浮動小籤卡（點擊直接高清放大與下載）
 * --------------------------------------------------------------------------
 */
(function () {
  'use strict';

  /* =========================================================================
   * 1. 圖片路徑設定（直接讀取你的原圖，絕不使用手繪假圖）
   * ========================================================================= */
  const DIELINE_PHOTO_URLS = [
    'assets/IMG_0677.jpg',
    './assets/IMG_0677.jpg',
    '/assets/IMG_0677.jpg',
    'assets/IMG_0677_2.jpg',
    './assets/IMG_0677_2.jpg',
    'IMG_0677.jpg',
    'IMG_0677_2.jpg'
  ];

  // IMG_0677.jpg（1200×896）六面精準裁切像素座標（完全避開虛線與折邊）
  const DIELINE_BASE_W = 1200;
  const DIELINE_BASE_H = 896;
  const DIELINE_CROPS = {
    left:   { x0: 90,  y0: 250, sw: 247, sh: 421 }, // 左面：姻緣籤
    front:  { x0: 343, y0: 250, sw: 256, sh: 421 }, // 正面：月老牽線局
    right:  { x0: 605, y0: 250, sw: 256, sh: 421 }, // 右面：全系列款式
    back:   { x0: 867, y0: 250, sw: 254, sh: 421 }, // 背面：願結良緣盤長結
    top:    { x0: 343, y0: 77,  sw: 256, sh: 167 }, // 頂蓋：緣字圓章
    bottom: { x0: 343, y0: 677, sw: 256, sh: 163 }  // 底面：條碼
  };

  // 若找不到完整展開圖，自動備援讀取已切好的六張單面圖
  const BOX_FACE_FALLBACK_URLS = {
    front:  ['assets/box-faces/front.jpg',  './assets/box-faces/front.jpg'],
    back:   ['assets/box-faces/back.jpg',   './assets/box-faces/back.jpg'],
    left:   ['assets/box-faces/left.jpg',   './assets/box-faces/left.jpg'],
    right:  ['assets/box-faces/right.jpg',  './assets/box-faces/right.jpg'],
    top:    ['assets/box-faces/top.jpg',    './assets/box-faces/top.jpg'],
    bottom: ['assets/box-faces/bottom.jpg', './assets/box-faces/bottom.jpg']
  };

  // 六款專屬小籤卡路徑（對齊你資料夾中的 assets/cards/*.jpg）
  const CARD_IMAGE_URLS = {
    moon_old:       ['assets/cards/moon_old.jpg',       './assets/cards/moon_old.jpg',       '/assets/cards/moon_old.jpg',       'assets/cards/IMG_0887.jpg'],
    thread_spool:   ['assets/cards/thread_spool.jpg',   './assets/cards/thread_spool.jpg',   '/assets/cards/thread_spool.jpg',   'assets/cards/IMG_0888.jpg'],
    heart_ornament: ['assets/cards/heart_ornament.jpg', './assets/cards/heart_ornament.jpg', '/assets/cards/heart_ornament.jpg', 'assets/cards/IMG_0889.jpg'],
    white_charm:    ['assets/cards/white_charm.jpg',    './assets/cards/white_charm.jpg',    '/assets/cards/white_charm.jpg',    'assets/cards/IMG_0890.jpg'],
    yuan_sticks:    ['assets/cards/yuan_sticks.jpg',    './assets/cards/yuan_sticks.jpg',    '/assets/cards/yuan_sticks.jpg',    'assets/cards/IMG_0891.jpg'],
    book:           ['assets/cards/book.jpg',           './assets/cards/book.jpg',           '/assets/cards/book.jpg',           'assets/cards/IMG_0892.jpg']
  };

  /* =========================================================================
   * 2. 六款商品設定（紅線軸為 10% 隱藏款，其餘五款各 18%）
   * ========================================================================= */
  const PRODUCTS = [
    {
      art: 'moon_old',
      cardName: '月老',
      shopName: '月老公仔',
      size: '高 5 cm × 寬 4 cm',
      weight: 18,
      isSecret: false,
      clue: '手感沉穩紮實、重心偏低，上下搖晃幾乎沒有多餘空隙。',
      quote: '紅線牽緣，良緣天成'
    },
    {
      art: 'thread_spool',
      cardName: '紅線軸',
      shopName: '緣線柱',
      size: '高 4.5 cm × 寬 3 cm',
      weight: 10,
      isSecret: true,
      clue: '手感圓潤均勻、份量獨特，輕搖時傳出細膩沉穩的柱體迴響……似乎是隱藏款！',
      quote: '千里一線，姻緣天定'
    },
    {
      art: 'heart_ornament',
      cardName: '心緣',
      shopName: '緣心擺飾',
      size: '高 3.5 cm × 寬 3.5 cm',
      weight: 18,
      isSecret: false,
      clue: '份量適中且上下略有留白，重心集中在底部圓盤處。',
      quote: '心心相印，緣深情長'
    },
    {
      art: 'white_charm',
      cardName: '緣分牌',
      shopName: '緣符瓶',
      size: '高 2.5 cm × 寬 2 cm',
      weight: 18,
      isSecret: false,
      clue: '重量最輕巧、盒內空間感較大，輕晃時發出清脆小響聲。',
      quote: '緣定此生，相守相伴'
    },
    {
      art: 'yuan_sticks',
      cardName: '籤筒',
      shopName: '緣籤筒',
      size: '高 6 cm × 寬 1 cm',
      weight: 18,
      isSecret: false,
      clue: '上下高度特別貼近盒頂，彷彿聽見細微的竹籤沙沙聲。',
      quote: '靈籤指路，緣定終生'
    },
    {
      art: 'book',
      cardName: '良緣簿',
      shopName: '良緣簿',
      size: '高 4 cm × 寬 3 cm',
      weight: 18,
      isSecret: false,
      clue: '方正立體的微碰撞聲，搖起來感覺像一本精巧小冊子。',
      quote: '金石良緣，簿載幸福'
    }
  ];

  // 四種 3D 列印質感色票（搭配 convertSRGBToLinear 還原溫潤實物木色）
  const FINISHES = {
    wood:  { color: 0xAE774D, roughness: 0.56, metalness: 0.03 },
    rose:  { color: 0xCE8E8B, roughness: 0.56, metalness: 0.02 },
    ivory: { color: 0xFAF7F2, roughness: 0.60, metalness: 0.01 },
    gold:  { color: 0xCCA56B, roughness: 0.34, metalness: 0.42 }
  };

  // CSS 3D 盲盒像素比例（完全對齊 IMG_0677.jpg 各面比例：256:421 與 256:167）
  const BOX_W = 148;
  const BOX_H = 242;
  const BOX_D = 98;
  const HW = BOX_W / 2; // 74
  const HH = BOX_H / 2; // 121
  const HD = BOX_D / 2; // 49

  /* =========================================================================
   * 3. 注入 CSS 3D 盲盒、3D 浮動小籤卡與放大燈箱樣式
   * ========================================================================= */
  function injectStyles() {
    if (document.getElementById('bb-hybrid-3d-style')) return;
    const style = document.createElement('style');
    style.id = 'bb-hybrid-3d-style';
    style.textContent = [
      '#bb-canvas-wrap { position: relative !important; overflow: hidden !important; }',
      '#bb-canvas { position: relative; z-index: 2; }',
      '.bb-hud-top { z-index: 12 !important; }',
      '.bb-clue { z-index: 12 !important; }',
      '.bb-loading { z-index: 13 !important; }',

      /* CSS 3D 實圖舞台層 */
      '.bb-css3d-stage { position: absolute; inset: 0; z-index: 4; perspective: 1150px; perspective-origin: 50% 42%; pointer-events: none; overflow: hidden; }',
      '.bb-css3d-world { position: absolute; left: 50%; top: 53%; width: 0; height: 0; transform-style: preserve-3d; -webkit-transform-style: preserve-3d; }',

      /* 單一 3D 盲盒容器（嚴禁加 opacity/filter/will-change:opacity，避免瀏覽器壓平 preserve-3d） */
      '.bb-css-box-wrap { position: absolute; left: -' + HW + 'px; top: -' + HH + 'px; width: ' + BOX_W + 'px; height: ' + BOX_H + 'px; transform-style: preserve-3d; -webkit-transform-style: preserve-3d; pointer-events: auto; cursor: pointer; }',
      '.bb-css-box-shadow { position: absolute; left: 50%; top: 50%; width: ' + (BOX_W + 26) + 'px; height: ' + (BOX_D + 30) + 'px; margin-left: -' + ((BOX_W + 26) / 2) + 'px; margin-top: -' + ((BOX_D + 30) / 2) + 'px; border-radius: 18px; background: radial-gradient(ellipse at center, rgba(56, 36, 30, 0.30) 0%, rgba(56, 36, 30, 0.10) 55%, rgba(56, 36, 30, 0) 78%); transform: translateY(' + (HH + 4) + 'px) rotateX(90deg); pointer-events: none; }',

      /* 六面貼圖共用樣式（加上 backface-visibility: hidden 確保背面絕不穿透正面） */
      '.bb-face { position: absolute; overflow: hidden; background-color: #FAF2EB; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: inset 0 0 0 1px rgba(120, 74, 62, 0.18); pointer-events: auto; }',
      '.bb-face img { position: absolute; display: block; max-width: none !important; max-height: none !important; pointer-events: none; user-select: none; -webkit-user-drag: none; }',
      '.bb-face-front  { width: ' + BOX_W + 'px; height: ' + BOX_H + 'px; left: 0; top: 0; transform: translateZ(' + HD + 'px); }',
      '.bb-face-back   { width: ' + BOX_W + 'px; height: ' + BOX_H + 'px; left: 0; top: 0; transform: rotateY(180deg) translateZ(' + HD + 'px); }',
      '.bb-face-right  { width: ' + BOX_D + 'px; height: ' + BOX_H + 'px; left: ' + ((BOX_W - BOX_D) / 2) + 'px; top: 0; transform: rotateY(90deg) translateZ(' + HW + 'px); }',
      '.bb-face-left   { width: ' + BOX_D + 'px; height: ' + BOX_H + 'px; left: ' + ((BOX_W - BOX_D) / 2) + 'px; top: 0; transform: rotateY(-90deg) translateZ(' + HW + 'px); }',
      '.bb-face-bottom { width: ' + BOX_W + 'px; height: ' + BOX_D + 'px; left: 0; top: ' + ((BOX_H - BOX_D) / 2) + 'px; background-color: #D56461; transform: rotateX(-90deg) translateZ(' + HH + 'px); }',
      '.bb-face-right::after, .bb-face-left::after, .bb-face-back::after { content: ""; position: absolute; inset: 0; pointer-events: none; }',
      '.bb-face-right::after { background: rgba(65, 38, 30, 0.08); }',
      '.bb-face-left::after { background: rgba(65, 38, 30, 0.04); }',
      '.bb-face-back::after { background: rgba(65, 38, 30, 0.06); }',
      '.bb-face-cavity { position: absolute; width: ' + (BOX_W - 4) + 'px; height: ' + (BOX_D - 4) + 'px; left: 2px; top: ' + ((BOX_H - BOX_D) / 2 + 2) + 'px; background: radial-gradient(circle, #D8A59E 0%, #B77C76 100%); backface-visibility: hidden; -webkit-backface-visibility: hidden; transform: rotateX(90deg) translateZ(' + (HH - 3) + 'px); pointer-events: none; }',

      /* 後掀式「緣」字頂蓋（以背面頂緣為鉸鏈軸） */
      '.bb-lid-pivot { position: absolute; left: 0; top: 0; width: ' + BOX_W + 'px; height: ' + BOX_D + 'px; transform-style: preserve-3d; -webkit-transform-style: preserve-3d; transform-origin: 50% 0% 0; transform: translateZ(-' + HD + 'px) rotateX(90deg); pointer-events: auto; }',
      '.bb-face-top-outer { position: absolute; inset: 0; overflow: hidden; background-color: #F9F4F0; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: inset 0 0 0 1px rgba(120, 74, 62, 0.18); }',
      '.bb-face-top-outer img { position: absolute; display: block; max-width: none !important; max-height: none !important; pointer-events: none; user-select: none; -webkit-user-drag: none; }',
      '.bb-face-top-inner { position: absolute; inset: 0; background: linear-gradient(180deg, #F4C8C2 0%, #E7ABA4 100%); transform: rotateX(180deg); backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: inset 0 0 0 1px rgba(120, 74, 62, 0.22); }',

      /* 正面上緣金色撕拉條 */
      '.bb-tear-strip { position: absolute; left: -2px; top: 4px; width: ' + (BOX_W + 4) + 'px; height: 9px; border-radius: 2px; background: linear-gradient(90deg, #B58749 0%, #EAD09B 48%, #B58749 100%); box-shadow: 0 2px 5px rgba(56, 36, 30, 0.25); backface-visibility: hidden; -webkit-backface-visibility: hidden; transform: translateZ(' + (HD + 1.5) + 'px); pointer-events: none; }',

      /* 階段四：右側 3D 浮動立體雙面小籤卡（同樣不設 will-change: opacity 保持真正 3D 雙面） */
      '.bb-css-card-wrap { position: absolute; left: -86px; top: -150px; width: 172px; height: 300px; transform-style: preserve-3d; -webkit-transform-style: preserve-3d; pointer-events: auto; cursor: zoom-in; display: none; }',
      '.bb-css-card-front { position: absolute; inset: 0; border-radius: 12px; padding: 5px; background: linear-gradient(135deg, #DFB97E 0%, #C6A072 50%, #A97F4D 100%); box-shadow: 0 18px 34px rgba(56, 36, 30, 0.26); backface-visibility: hidden; -webkit-backface-visibility: hidden; transform: translateZ(2px); }',
      '.bb-css-card-front.is-secret { background: linear-gradient(135deg, #F2D59B 0%, #C8974E 50%, #9E6E2E 100%); box-shadow: 0 20px 42px rgba(184, 134, 64, 0.42); }',
      '.bb-css-card-front img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 8px; background: #FFFDFB; pointer-events: none; user-select: none; -webkit-user-drag: none; }',
      '.bb-css-card-back { position: absolute; inset: 0; border-radius: 12px; background: #9E3430; border: 4px solid #D9B47A; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: #FFF7EB; backface-visibility: hidden; -webkit-backface-visibility: hidden; transform: rotateY(180deg) translateZ(2px); box-shadow: 0 18px 34px rgba(56, 36, 30, 0.26); }',
      '.bb-css-card-back-seal { width: 74px; height: 74px; border-radius: 50%; border: 3px solid #F5DFBA; display: flex; align-items: center; justify-content: center; font-family: "Noto Serif TC", serif; font-size: 38px; font-weight: 700; }',
      '.bb-css-card-back-txt { font-family: "Noto Serif TC", serif; font-size: 16px; letter-spacing: 0.16em; }',

      /* 揭曉面板左右並排（左側小卡 ＋ 右側商品資訊） */
      '.bb-reveal-box { max-width: 780px !important; text-align: left !important; padding: 20px 22px !important; }',
      '.bb-reveal-grid { display: grid; grid-template-columns: 196px 1fr; gap: 22px; align-items: center; }',
      '.bb-card-col { display: flex; flex-direction: column; align-items: center; gap: 10px; }',
      '.bb-card-frame { width: 100%; max-width: 196px; padding: 6px; border-radius: 14px; background: #EFE3D8; border: 2px solid #C6A072; cursor: zoom-in; transition: transform 0.2s ease, box-shadow 0.2s ease; box-shadow: 0 10px 22px rgba(70, 45, 41, 0.14); }',
      '.bb-card-frame:hover { transform: translateY(-3px); box-shadow: 0 14px 26px rgba(70, 45, 41, 0.2); }',
      '.bb-card-frame.is-secret { background: #E9C689; border-color: #A57C4B; }',
      '.bb-card-frame img { display: block; width: 100%; height: auto; border-radius: 9px; background: #FFFDFB; }',
      '.bb-card-btns { display: flex; gap: 6px; width: 100%; }',
      '.bb-mini-btn { flex: 1; padding: 6px 8px; border-radius: 999px; border: 1px solid #CEB5AD; background: #FFFDFB; color: #462D29; font-size: 0.78rem; font-weight: 600; text-align: center; text-decoration: none; cursor: pointer; transition: background-color 0.2s ease; }',
      '.bb-mini-btn:hover { background: #F3E5E0; }',
      '.bb-info-col { display: flex; flex-direction: column; align-items: flex-start; }',
      '.bb-info-col .bb-reveal-quote { margin: 0 0 14px 0 !important; max-width: none !important; width: 100%; }',
      '.bb-info-col .bb-finishes { justify-content: flex-start !important; }',
      '.bb-info-col .bb-actions { justify-content: flex-start !important; }',

      /* 全螢幕高清放大燈箱 */
      '.bb-card-lightbox { position: fixed; inset: 0; z-index: 9999; background: rgba(34, 21, 18, 0.9); display: flex; align-items: center; justify-content: center; padding: 20px; }',
      '.bb-card-lightbox[hidden] { display: none !important; }',
      '.bb-lightbox-dialog { position: relative; width: min(92vw, 400px); background: #FFFDFB; border: 2px solid #C6A072; border-radius: 20px; padding: 16px; text-align: center; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45); }',
      '.bb-lightbox-close { position: absolute; top: -14px; right: -14px; width: 36px; height: 36px; border-radius: 50%; border: 2px solid #FFFDFB; background: #462D29; color: #FFFDFB; font-size: 20px; line-height: 1; cursor: pointer; }',
      '.bb-lightbox-img { display: block; width: 100%; max-height: 70vh; object-fit: contain; border-radius: 12px; margin-bottom: 12px; background: #F7F2EC; }',
      '.bb-lightbox-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; }',
      '.bb-lightbox-cap { font-size: 0.86rem; font-weight: 700; color: #382926; text-align: left; }',
      '@media (max-width: 680px) {',
      '  .bb-reveal-grid { grid-template-columns: 1fr; text-align: center; }',
      '  .bb-info-col { align-items: center; }',
      '  .bb-info-col .bb-finishes, .bb-info-col .bb-actions { justify-content: center !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* =========================================================================
   * 4. 主啟動函式
   * ========================================================================= */
  function initBlindBox3D() {
    try {
      if (typeof THREE === 'undefined') return;
      const canvas = document.getElementById('bb-canvas');
      const wrap = document.getElementById('bb-canvas-wrap');
      if (!canvas || !wrap) return;
      if (canvas.dataset.bbInitialized === '1') return;
      canvas.dataset.bbInitialized = '1';

      injectStyles();

      const statusPill = document.getElementById('bb-status-pill');
      const soundBtn = document.getElementById('bb-sound-btn');
      const clueEl = document.getElementById('bb-clue');
      const hintEl = document.getElementById('bb-hint');
      const actionsSelect = document.getElementById('bb-actions-select');
      const actionsShake = document.getElementById('bb-actions-shake');
      const revealBox = document.getElementById('bb-reveal-box');
      const revealBadge = document.getElementById('bb-reveal-badge');
      const revealTitle = document.getElementById('bb-reveal-title');
      const revealSub = document.getElementById('bb-reveal-sub');
      const revealQuote = document.getElementById('bb-reveal-quote');
      const stepEls = [1, 2, 3, 4].map(function (i) { return document.getElementById('bb-step-' + i); });

      // 升級 #bb-reveal-box 為左右並排（左側小籤卡 ＋ 右側介紹）
      let cardFrameEl = document.getElementById('bb-card-frame');
      let cardImgEl = document.getElementById('bb-card-img');
      let zoomCardBtn = document.getElementById('bb-zoom-card-btn');
      let saveCardBtn = document.getElementById('bb-save-card-btn');

      if (revealBox && !cardFrameEl) {
        const existingChildren = Array.from(revealBox.children);
        const grid = document.createElement('div');
        grid.className = 'bb-reveal-grid';

        const cardCol = document.createElement('div');
        cardCol.className = 'bb-card-col';

        cardFrameEl = document.createElement('div');
        cardFrameEl.id = 'bb-card-frame';
        cardFrameEl.className = 'bb-card-frame';
        cardFrameEl.title = '點擊放大檢視專屬小籤卡';

        cardImgEl = document.createElement('img');
        cardImgEl.id = 'bb-card-img';
        cardImgEl.alt = '專屬小籤卡';
        cardFrameEl.appendChild(cardImgEl);

        const cardBtns = document.createElement('div');
        cardBtns.className = 'bb-card-btns';

        zoomCardBtn = document.createElement('button');
        zoomCardBtn.id = 'bb-zoom-card-btn';
        zoomCardBtn.type = 'button';
        zoomCardBtn.className = 'bb-mini-btn';
        zoomCardBtn.textContent = '🔍 放大看卡';

        saveCardBtn = document.createElement('a');
        saveCardBtn.id = 'bb-save-card-btn';
        saveCardBtn.className = 'bb-mini-btn';
        saveCardBtn.textContent = '⬇ 儲存小卡';
        saveCardBtn.download = '月老小籤卡.jpg';

        cardBtns.appendChild(zoomCardBtn);
        cardBtns.appendChild(saveCardBtn);
        cardCol.appendChild(cardFrameEl);
        cardCol.appendChild(cardBtns);

        const infoCol = document.createElement('div');
        infoCol.className = 'bb-info-col';
        existingChildren.forEach(function (node) { infoCol.appendChild(node); });

        grid.appendChild(cardCol);
        grid.appendChild(infoCol);
        revealBox.appendChild(grid);
      }

      // 全螢幕高清放大燈箱
      let lightbox = document.getElementById('bb-card-lightbox');
      if (!lightbox) {
        lightbox = document.createElement('div');
        lightbox.id = 'bb-card-lightbox';
        lightbox.className = 'bb-card-lightbox';
        lightbox.hidden = true;
        lightbox.innerHTML =
          '<div class="bb-lightbox-dialog">' +
            '<button id="bb-lightbox-close" class="bb-lightbox-close" type="button" aria-label="關閉">×</button>' +
            '<img id="bb-lightbox-img" class="bb-lightbox-img" alt="高清專屬小籤卡" />' +
            '<div class="bb-lightbox-foot">' +
              '<span id="bb-lightbox-cap" class="bb-lightbox-cap">專屬小籤卡</span>' +
              '<a id="bb-lightbox-save" class="bb-btn bb-btn-gold" style="padding:8px 16px;font-size:0.84rem;text-decoration:none" download="月老小籤卡.jpg">⬇ 儲存圖片</a>' +
            '</div>' +
          '</div>';
        document.body.appendChild(lightbox);
      }
      const lightboxImg = document.getElementById('bb-lightbox-img');
      const lightboxCap = document.getElementById('bb-lightbox-cap');
      const lightboxSave = document.getElementById('bb-lightbox-save');
      const lightboxClose = document.getElementById('bb-lightbox-close');

      /* ---------------------------------------------------------------------
       * 5. Web Audio API 即時合成音效
       * --------------------------------------------------------------------- */
      let soundOn = true;
      let audioCtx = null;

      function getAudioCtx() {
        if (!soundOn) return null;
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().catch(function () {});
        }
        return audioCtx;
      }

      function playTap(freq) {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq || 440, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.07);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
      }

      function playShakeSound() {
        const ctx = getAudioCtx();
        if (!ctx) return;
        [0, 0.11, 0.22, 0.34, 0.45].forEach(function (delay, i) {
          const t = ctx.currentTime + delay;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(200 + (i % 2) * 75, t);
          osc.frequency.exponentialRampToValueAtTime(92, t + 0.07);
          gain.gain.setValueAtTime(0.15, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.09);
        });
      }

      function playTearAndChime(isSecret) {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const len = Math.floor(ctx.sampleRate * 0.24);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1800;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.15, ctx.currentTime);
        ng.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
        noise.connect(filter);
        filter.connect(ng);
        ng.connect(ctx.destination);
        noise.start();

        const notes = isSecret
          ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
          : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach(function (freq, idx) {
          const t = ctx.currentTime + 0.3 + idx * 0.085;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.11, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.65);
        });
      }

      if (soundBtn) {
        soundBtn.addEventListener('click', function () {
          soundOn = !soundOn;
          soundBtn.textContent = soundOn ? '🔊 音效：開' : '🔇 音效：關';
          if (soundOn) playTap(520);
        });
      }

      /* ---------------------------------------------------------------------
       * 6. 圖片路徑自動解析（純原生 Image 載入，file:// 與 https:// 皆 100% 暢通）
       * --------------------------------------------------------------------- */
      function resolveImageUrl(urlList, onFound, onNone) {
        const list = Array.isArray(urlList) ? urlList : [urlList];
        let idx = 0;
        function next() {
          if (idx >= list.length) {
            if (onNone) onNone();
            return;
          }
          const src = list[idx++];
          const img = new Image();
          img.onload = function () {
            if (img.naturalWidth > 0) onFound(src);
            else next();
          };
          img.onerror = next;
          img.src = src;
        }
        next();
      }

      /* ---------------------------------------------------------------------
       * 7. 建立 CSS 3D 實圖舞台（6 個立體六面盲盒 ＋ 浮動立體雙面小籤卡）
       * --------------------------------------------------------------------- */
      const cssStage = document.createElement('div');
      cssStage.className = 'bb-css3d-stage';
      const cssWorld = document.createElement('div');
      cssWorld.className = 'bb-css3d-world';
      cssStage.appendChild(cssWorld);
      wrap.appendChild(cssStage);

      // 建立單面 <img>（直接以精準百分比從 IMG_0677.jpg 裁切，零變形、零白邊）
      const allFaceImgRefs = { front: [], back: [], left: [], right: [], top: [], bottom: [] };

      function applyDielineCropToImg(imgEl, faceKey, srcUrl) {
        const r = DIELINE_CROPS[faceKey];
        imgEl.src = srcUrl;
        imgEl.style.width = ((DIELINE_BASE_W / r.sw) * 100) + '%';
        imgEl.style.height = ((DIELINE_BASE_H / r.sh) * 100) + '%';
        imgEl.style.left = ((-r.x0 / r.sw) * 100) + '%';
        imgEl.style.top = ((-r.y0 / r.sh) * 100) + '%';
      }

      function applySingleFaceImg(imgEl, srcUrl) {
        imgEl.src = srcUrl;
        imgEl.style.width = '100%';
        imgEl.style.height = '100%';
        imgEl.style.left = '0';
        imgEl.style.top = '0';
        imgEl.style.objectFit = 'cover';
      }

      // 2×3 盲盒排列座標（單位：px；左右微轉角度立刻展現立體側面與頂部「緣」字蓋）
      const CSS_GRID_POS = [
        { x: -205, y: -38, z: -125, ry:  16 },
        { x:    0, y: -38, z: -125, ry:  -6 },
        { x:  205, y: -38, z: -125, ry: -16 },
        { x: -205, y:  28, z:   75, ry:  16 },
        { x:    0, y:  28, z:   75, ry:  -6 },
        { x:  205, y:  28, z:   75, ry: -16 }
      ];

      const cssBoxes = [];
      let hoveredBoxIdx = -1;

      function createCssBox(index) {
        const boxEl = document.createElement('div');
        boxEl.className = 'bb-css-box-wrap';
        boxEl.dataset.boxIndex = String(index);

        const shadowEl = document.createElement('div');
        shadowEl.className = 'bb-css-box-shadow';
        boxEl.appendChild(shadowEl);

        const cavityEl = document.createElement('div');
        cavityEl.className = 'bb-face-cavity';
        boxEl.appendChild(cavityEl);

        ['front', 'back', 'right', 'left', 'bottom'].forEach(function (faceKey) {
          const faceDiv = document.createElement('div');
          faceDiv.className = 'bb-face bb-face-' + faceKey;
          const imgEl = document.createElement('img');
          imgEl.alt = '';
          applyDielineCropToImg(imgEl, faceKey, DIELINE_PHOTO_URLS[0]);
          allFaceImgRefs[faceKey].push(imgEl);
          faceDiv.appendChild(imgEl);
          boxEl.appendChild(faceDiv);
        });

        // 後掀式頂蓋（外層「緣」字原圖 ＋ 內層粉紅紙卡）
        const lidPivot = document.createElement('div');
        lidPivot.className = 'bb-lid-pivot';
        const topOuter = document.createElement('div');
        topOuter.className = 'bb-face-top-outer';
        const topImg = document.createElement('img');
        topImg.alt = '';
        applyDielineCropToImg(topImg, 'top', DIELINE_PHOTO_URLS[0]);
        allFaceImgRefs.top.push(topImg);
        topOuter.appendChild(topImg);

        const topInner = document.createElement('div');
        topInner.className = 'bb-face-top-inner';
        lidPivot.appendChild(topOuter);
        lidPivot.appendChild(topInner);
        boxEl.appendChild(lidPivot);

        // 金色撕拉條
        const tearStrip = document.createElement('div');
        tearStrip.className = 'bb-tear-strip';
        boxEl.appendChild(tearStrip);

        boxEl.addEventListener('pointerenter', function () {
          if (phase === 'SELECT') hoveredBoxIdx = index;
        });
        boxEl.addEventListener('pointerleave', function () {
          if (hoveredBoxIdx === index) hoveredBoxIdx = -1;
        });

        cssWorld.appendChild(boxEl);

        const home = CSS_GRID_POS[index];
        return {
          index: index,
          el: boxEl,
          lidPivot: lidPivot,
          tearStrip: tearStrip,
          home: home,
          x: home.x,
          y: home.y,
          z: home.z,
          rx: -16,
          ry: home.ry,
          rz: 0,
          scale: 1
        };
      }

      for (let i = 0; i < 6; i++) {
        cssBoxes.push(createCssBox(i));
      }

      // 偵測正確的 IMG_0677.jpg 路徑；找不到才退而套用 assets/box-faces/*.jpg
      resolveImageUrl(
        DIELINE_PHOTO_URLS,
        function (resolvedSrc) {
          Object.keys(allFaceImgRefs).forEach(function (faceKey) {
            allFaceImgRefs[faceKey].forEach(function (imgEl) {
              applyDielineCropToImg(imgEl, faceKey, resolvedSrc);
            });
          });
        },
        function () {
          Object.keys(allFaceImgRefs).forEach(function (faceKey) {
            resolveImageUrl(BOX_FACE_FALLBACK_URLS[faceKey], function (faceSrc) {
              allFaceImgRefs[faceKey].forEach(function (imgEl) {
                applySingleFaceImg(imgEl, faceSrc);
              });
            });
          });
        }
      );

      // 建立階段四：3D 浮動立體雙面小籤卡
      const cssCardWrap = document.createElement('div');
      cssCardWrap.className = 'bb-css-card-wrap';
      cssCardWrap.title = '點擊放大檢視專屬小籤卡';

      const cssCardFront = document.createElement('div');
      cssCardFront.className = 'bb-css-card-front';
      const cssCardImg = document.createElement('img');
      cssCardImg.alt = '專屬小籤卡';
      cssCardFront.appendChild(cssCardImg);

      const cssCardBack = document.createElement('div');
      cssCardBack.className = 'bb-css-card-back';
      cssCardBack.innerHTML =
        '<div class="bb-css-card-back-seal">緣</div>' +
        '<div class="bb-css-card-back-txt">月老牽線局</div>';

      cssCardWrap.appendChild(cssCardFront);
      cssCardWrap.appendChild(cssCardBack);
      cssWorld.appendChild(cssCardWrap);

      // 解析六張專屬小籤卡實拍圖路徑
      const cardDisplaySrc = {};
      let currentProduct = null;

      PRODUCTS.forEach(function (p) {
        cardDisplaySrc[p.art] = CARD_IMAGE_URLS[p.art][0];
        resolveImageUrl(CARD_IMAGE_URLS[p.art], function (resolvedSrc) {
          cardDisplaySrc[p.art] = resolvedSrc;
          if (currentProduct && currentProduct.art === p.art) {
            cssCardImg.src = resolvedSrc;
            if (cardImgEl) cardImgEl.src = resolvedSrc;
            if (saveCardBtn) saveCardBtn.href = resolvedSrc;
            if (lightbox && !lightbox.hidden) {
              if (lightboxImg) lightboxImg.src = resolvedSrc;
              if (lightboxSave) lightboxSave.href = resolvedSrc;
            }
          }
        });
      });

      /* ---------------------------------------------------------------------
       * 8. Three.js 場景（專門負責實物 3D 公仔、圓盤底座與開箱桃花金光粒子）
       * --------------------------------------------------------------------- */
      function srgbColor(hex) {
        return new THREE.Color(hex).convertSRGBToLinear();
      }

      const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
      camera.position.set(0.2, 0.8, 4.9);

      const hemiLight = new THREE.HemisphereLight(0xFFFBF7, 0xDFC7BE, 1.05);
      hemiLight.color.convertSRGBToLinear();
      hemiLight.groundColor.convertSRGBToLinear();
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xFFF8F0, 1.05);
      keyLight.color.convertSRGBToLinear();
      keyLight.position.set(4.5, 8.5, 6.8);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xF6D9D1, 0.45);
      fillLight.color.convertSRGBToLinear();
      fillLight.position.set(-5.2, 3.5, 4.2);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xFFEBD9, 0.38);
      rimLight.color.convertSRGBToLinear();
      rimLight.position.set(0.5, 4.2, -6.5);
      scene.add(rimLight);

      const shadowFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 24),
        new THREE.ShadowMaterial({ opacity: 0.14 })
      );
      shadowFloor.rotation.x = -Math.PI / 2;
      shadowFloor.position.y = -1.24;
      shadowFloor.receiveShadow = true;
      scene.add(shadowFloor);

      // 揭曉群組（圓盤底座 ＋ 3D 實體公仔）
      const revealGroup = new THREE.Group();
      revealGroup.visible = false;
      scene.add(revealGroup);

      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.12, 1.26, 0.16, 48),
        new THREE.MeshStandardMaterial({
          color: srgbColor(0xE8D8CF),
          roughness: 0.7,
          metalness: 0.04
        })
      );
      pedestal.position.set(-0.62, -1.16, 0);
      pedestal.receiveShadow = true;
      revealGroup.add(pedestal);

      const figurePivot = new THREE.Group();
      figurePivot.position.set(-0.62, 0, 0);
      revealGroup.add(figurePivot);

      const figureMat = new THREE.MeshStandardMaterial({
        color: srgbColor(FINISHES.wood.color),
        roughness: FINISHES.wood.roughness,
        metalness: FINISHES.wood.metalness
      });

      /* ---------------------------------------------------------------------
       * 9. 實物 3D 公仔載入（嚴格比對款式 key，絕不誤抓其他模型）
       * --------------------------------------------------------------------- */
      const gltfLoader = typeof THREE.GLTFLoader === 'function' ? new THREE.GLTFLoader() : null;
      const modelCache = {};

      function base64ToArrayBuffer(b64) {
        const clean = b64.indexOf(',') >= 0 ? b64.split(',').pop() : b64;
        const bin = atob(clean.trim());
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes.buffer;
      }

      // 嚴格只取對應 art 名稱的模型資料，避免誤拿 showcase-3d.js 已載入的其他商品
      function getExactModelBase64(art) {
        if (!art) return null;
        const known = [
          window.__YUELAO_GLB__,
          window.__YUELAO_MODELS__,
          window.YUELAO_MODELS,
          window.YUELAO_3D_MODELS,
          window.MODEL_DATA,
          window.MODELS,
          window.EMBEDDED_MODELS
        ];
        for (let i = 0; i < known.length; i++) {
          const obj = known[i];
          if (obj && typeof obj === 'object' && typeof obj[art] === 'string') {
            const raw = obj[art].trim();
            const clean = raw.indexOf(',') >= 0 ? raw.split(',').pop().trim() : raw;
            if (clean.indexOf('Z2xURg') === 0) return clean;
          }
        }
        return null;
      }

      function loadModelScriptBase64(art) {
        if (modelCache[art]) return Promise.resolve(modelCache[art]);
        const immediate = getExactModelBase64(art);
        if (immediate) {
          modelCache[art] = immediate;
          return Promise.resolve(immediate);
        }
        return new Promise(function (resolve) {
          const script = document.createElement('script');
          script.src = 'assets/models/' + art + '.js?bb=' + Date.now();
          script.async = true;
          script.onload = function () {
            script.remove();
            const found = getExactModelBase64(art);
            if (found) modelCache[art] = found;
            resolve(found || null);
          };
          script.onerror = function () {
            script.remove();
            resolve(null);
          };
          document.head.appendChild(script);
        });
      }

      function normalizeModel(root, targetSize) {
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const sc = (targetSize || 1.8) / maxDim;
        root.scale.multiplyScalar(sc);
        root.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(root);
        box2.getCenter(center);
        root.position.x -= center.x;
        root.position.z -= center.z;
        root.position.y -= box2.min.y + 1.06;
        root.traverse(function (o) {
          if (o.isMesh) {
            if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
            o.castShadow = true;
            o.receiveShadow = true;
            if (!o.userData.keepMat) o.material = figureMat;
          }
        });
        return root;
      }

      function buildProceduralFigurine(art) {
        const root = new THREE.Group();
        if (art === 'thread_spool') {
          const core = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 28), figureMat);
          core.position.y = 0.63;
          const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.65, 0.16, 32), figureMat);
          bot.position.y = 0.08;
          const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 32), figureMat);
          top.position.y = 1.18;
          root.add(bot, top, core);
        } else if (art === 'book') {
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.34), figureMat);
          body.position.y = 0.64;
          root.add(body);
        } else {
          const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 24), figureMat);
          body.position.y = 0.7;
          root.add(body);
        }
        return normalizeModel(root, 1.8);
      }

      let loadToken = 0;
      async function mountFigurine(product) {
        const myToken = ++loadToken;
        while (figurePivot.children.length) figurePivot.remove(figurePivot.children[0]);

        // 更新浮動 3D 小籤卡照片與隱藏款金框
        cssCardImg.src = cardDisplaySrc[product.art];
        cssCardFront.classList.toggle('is-secret', !!product.isSecret);

        const tempFig = buildProceduralFigurine(product.art);
        figurePivot.add(tempFig);

        if (!gltfLoader) return;

        const b64 = await loadModelScriptBase64(product.art);
        if (myToken !== loadToken) return;
        if (b64) {
          try {
            gltfLoader.parse(
              base64ToArrayBuffer(b64),
              '',
              function (gltf) {
                if (myToken !== loadToken) return;
                while (figurePivot.children.length) figurePivot.remove(figurePivot.children[0]);
                figurePivot.add(normalizeModel(gltf.scene, 1.8));
              },
              function () {}
            );
            return;
          } catch (_) {}
        }

        if (location.protocol !== 'file:') {
          gltfLoader.load(
            'assets/products/' + product.art + '.glb',
            function (gltf) {
              if (myToken !== loadToken) return;
              while (figurePivot.children.length) figurePivot.remove(figurePivot.children[0]);
              figurePivot.add(normalizeModel(gltf.scene, 1.8));
            },
            undefined,
            function () {}
          );
        }
      }

      /* ---------------------------------------------------------------------
       * 10. 開箱桃花與金光粒子
       * --------------------------------------------------------------------- */
      const particleGroup = new THREE.Group();
      scene.add(particleGroup);
      const particles = [];

      function clearParticles() {
        while (particles.length) {
          const m = particles.pop();
          particleGroup.remove(m);
          m.geometry.dispose();
          m.material.dispose();
        }
      }

      function spawnParticles(isSecret) {
        clearParticles();
        const count = isSecret ? 64 : 36;
        const colors = isSecret
          ? [0xE6B86A, 0xFFF3D6, 0xF2B5B0, 0xD89B54]
          : [0xF2B8B3, 0xFFE6DF, 0xDFB781, 0xE69E98];
        for (let i = 0; i < count; i++) {
          const isGold = isSecret ? (i % 2 === 0) : (i % 3 === 0);
          const geo = isGold ? new THREE.OctahedronGeometry(0.065, 0) : new THREE.CircleGeometry(0.075, 7);
          const mat = new THREE.MeshStandardMaterial({
            color: srgbColor(colors[i % colors.length]),
            roughness: isGold ? 0.25 : 0.65,
            metalness: isGold ? 0.55 : 0.05,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 1
          });
          const m = new THREE.Mesh(geo, mat);
          m.position.set((Math.random() - 0.5) * 0.6, 0.7, (Math.random() - 0.5) * 0.6);
          const a = Math.random() * Math.PI * 2;
          const sp = 1.5 + Math.random() * 2.4;
          m.userData = {
            vx: Math.cos(a) * sp,
            vy: 2.3 + Math.random() * 2.5,
            vz: Math.sin(a) * sp,
            rx: (Math.random() - 0.5) * 8,
            ry: (Math.random() - 0.5) * 8,
            life: 0,
            maxLife: 1.5 + Math.random() * 0.9
          };
          particleGroup.add(m);
          particles.push(m);
        }
      }

      /* ---------------------------------------------------------------------
       * 11. 四階段流程狀態管理
       * --------------------------------------------------------------------- */
      let phase = 'SELECT'; // SELECT | INSPECT | OPENING | REVEAL
      let selectedBoxIdx = -1;
      let shakeTimer = 0;
      let openProgress = 0;
      let burstFired = false;

      // 旋轉狀態（角度：弧度，轉換給 CSS 3D 時轉為 deg）
      let targetRotY = 0;
      let targetRotX = 0.08;
      let curRotY = 0;
      let curRotX = 0.08;
      let isDragging = false;
      let dragMoved = 0;
      let lastX = 0;
      let lastY = 0;

      function pickWeightedProduct() {
        const total = PRODUCTS.reduce(function (s, p) { return s + p.weight; }, 0);
        let r = Math.random() * total;
        for (let i = 0; i < PRODUCTS.length; i++) {
          r -= PRODUCTS[i].weight;
          if (r <= 0) return PRODUCTS[i];
        }
        return PRODUCTS[0];
      }

      function updateSteps(activeStep) {
        stepEls.forEach(function (el, idx) {
          if (!el) return;
          const n = idx + 1;
          el.classList.toggle('active', n === activeStep);
          el.classList.toggle('done', n < activeStep);
        });
      }

      const swatchBtns = Array.from(document.querySelectorAll('#bb-finishes .bb-swatch'));
      function setFinish(key) {
        const f = FINISHES[key] || FINISHES.wood;
        figureMat.color.copy(srgbColor(f.color));
        figureMat.roughness = f.roughness;
        figureMat.metalness = f.metalness;
        figureMat.needsUpdate = true;
        swatchBtns.forEach(function (b) {
          b.classList.toggle('active', b.dataset.finish === key);
        });
      }

      function openCardLightbox() {
        if (!currentProduct || !lightbox) return;
        const src = cardDisplaySrc[currentProduct.art];
        if (lightboxImg) lightboxImg.src = src;
        if (lightboxCap) {
          lightboxCap.textContent = (currentProduct.isSecret ? '★ 隱藏款｜' : '專屬小籤卡｜') +
            currentProduct.cardName + '・「' + currentProduct.quote + '」';
        }
        if (lightboxSave) {
          lightboxSave.href = src;
          lightboxSave.download = '月老小籤卡_' + currentProduct.cardName + '.jpg';
        }
        lightbox.hidden = false;
      }

      function enterSelectPhase() {
        phase = 'SELECT';
        selectedBoxIdx = -1;
        hoveredBoxIdx = -1;
        currentProduct = null;
        shakeTimer = 0;
        openProgress = 0;
        clearParticles();
        revealGroup.visible = false;
        cssCardWrap.style.display = 'none';

        cssBoxes.forEach(function (b) {
          b.el.style.display = 'block';
          b.el.style.pointerEvents = 'auto';
          b.el.style.cursor = 'pointer';
          b.x = b.home.x;
          b.y = b.home.y;
          b.z = b.home.z;
          b.rx = -16;
          b.ry = b.home.ry;
          b.rz = 0;
          b.scale = 1;
          b.lidPivot.style.transform = 'translateZ(-' + HD + 'px) rotateX(90deg)';
          b.tearStrip.style.display = 'block';
          b.tearStrip.style.opacity = '1';
          b.tearStrip.style.transform = 'translateZ(' + (HD + 1.5) + 'px)';
        });

        updateSteps(1);
        wrap.style.touchAction = 'pan-y';
        wrap.style.cursor = 'default';
        if (statusPill) statusPill.textContent = '點擊任一盒「月老牽線局」開始';
        if (hintEl) hintEl.textContent = '點選上方 6 個立體盲盒中的任一盒，先看包裝、聽搖盒手感，再親手拆開。';
        if (clueEl) clueEl.hidden = true;
        if (actionsSelect) actionsSelect.hidden = false;
        if (actionsShake) actionsShake.hidden = true;
        if (revealBox) revealBox.hidden = true;
      }

      function enterInspectPhase(idx) {
        phase = 'INSPECT';
        selectedBoxIdx = idx;
        currentProduct = pickWeightedProduct();
        shakeTimer = 0;
        targetRotY = 0.42;
        targetRotX = -0.14;
        curRotY = 0.42;
        curRotX = -0.14;
        playTap(460);

        cssBoxes.forEach(function (b, i) {
          b.el.style.pointerEvents = 'none';
          b.el.style.cursor = 'grab';
          if (i === idx) {
            b.el.style.display = 'block';
          }
        });

        // 預先載入實物 3D 模型，撕開時立刻呈現
        mountFigurine(currentProduct);

        updateSteps(2);
        wrap.style.touchAction = 'none';
        wrap.style.cursor = 'grab';
        if (statusPill) statusPill.textContent = '已選第 ' + (idx + 1) + ' 盒｜拖曳可 360° 細看六面包裝';
        if (hintEl) hintEl.textContent = '拖曳可旋轉看包裝細節；按「搖一搖聽聲」感受手感，再按「撕開拆盒」！';
        if (clueEl) clueEl.hidden = true;
        if (actionsSelect) actionsSelect.hidden = true;
        if (actionsShake) actionsShake.hidden = false;
        if (revealBox) revealBox.hidden = true;
      }

      function enterOpeningPhase() {
        if (phase !== 'INSPECT' || !currentProduct) return;
        phase = 'OPENING';
        openProgress = 0;
        burstFired = false;
        shakeTimer = 0;
        if (clueEl) clueEl.hidden = true;
        if (actionsShake) actionsShake.hidden = true;
        updateSteps(3);
        if (statusPill) statusPill.textContent = '撕開金色封條，小物與專屬小籤卡揭曉中…';
        if (hintEl) hintEl.textContent = '盒蓋開啟中，請稍候…';
        playTearAndChime(currentProduct.isSecret);

        targetRotY = 0.22;
        targetRotX = -0.26;

        revealGroup.visible = true;
        figurePivot.scale.setScalar(0.01);
        pedestal.scale.setScalar(0.01);
        cssCardWrap.style.display = 'block';
        cssCardWrap.style.transform = 'translate3d(0px, 120px, 20px) rotateY(180deg) scale3d(0.01, 0.01, 0.01)';
      }

      function enterRevealPhase() {
        if (!currentProduct) return;
        phase = 'REVEAL';
        targetRotY = 0;
        targetRotX = 0.08;
        curRotY = 0;
        curRotX = 0.08;

        cssBoxes.forEach(function (b) { b.el.style.display = 'none'; });
        revealGroup.visible = true;
        figurePivot.scale.setScalar(1);
        pedestal.scale.setScalar(1);
        cssCardWrap.style.display = 'block';

        updateSteps(4);
        wrap.style.touchAction = 'none';
        wrap.style.cursor = 'grab';
        if (statusPill) statusPill.textContent = '360° 旋轉鑑賞｜點擊右側 3D 小籤卡可放大';
        if (hintEl) hintEl.textContent = '可拖曳旋轉 3D 公仔、切換四種質感，或點擊專屬小籤卡放大與儲存。';
        if (clueEl) clueEl.hidden = true;
        if (actionsSelect) actionsSelect.hidden = true;
        if (actionsShake) actionsShake.hidden = true;

        const src = cardDisplaySrc[currentProduct.art];
        cssCardImg.src = src;
        if (cardImgEl) cardImgEl.src = src;
        if (cardFrameEl) cardFrameEl.classList.toggle('is-secret', !!currentProduct.isSecret);
        if (saveCardBtn) {
          saveCardBtn.href = src;
          saveCardBtn.download = '月老小籤卡_' + currentProduct.cardName + '.jpg';
        }

        if (revealBadge) {
          revealBadge.textContent = currentProduct.isSecret ? '★ 10% 稀有隱藏款 ★' : '全 5 款｜1 隱藏款';
          revealBadge.className = 'bb-badge' + (currentProduct.isSecret ? ' secret' : '');
        }
        if (revealTitle) {
          revealTitle.textContent = currentProduct.cardName +
            (currentProduct.shopName !== currentProduct.cardName ? '（' + currentProduct.shopName + '）' : '');
        }
        if (revealSub) revealSub.textContent = '掌心成品尺寸：' + currentProduct.size;
        if (revealQuote) revealQuote.textContent = '「' + currentProduct.quote + '」';
        if (revealBox) revealBox.hidden = false;
      }

      /* ---------------------------------------------------------------------
       * 12. 按鈕與拖曳旋轉事件綁定
       * --------------------------------------------------------------------- */
      const randomBtn = document.getElementById('bb-random-btn');
      const backBtn = document.getElementById('bb-back-btn');
      const shakeBtn = document.getElementById('bb-shake-btn');
      const openBtn = document.getElementById('bb-open-btn');
      const againBtn = document.getElementById('bb-again-btn');

      if (randomBtn) {
        randomBtn.addEventListener('click', function () {
          enterInspectPhase(Math.floor(Math.random() * 6));
        });
      }
      if (backBtn) {
        backBtn.addEventListener('click', function () {
          playTap(340);
          enterSelectPhase();
        });
      }
      if (shakeBtn) {
        shakeBtn.addEventListener('click', function () {
          if (phase !== 'INSPECT' || !currentProduct) return;
          shakeTimer = 0.7;
          playShakeSound();
          if (clueEl) {
            clueEl.textContent = '手感提示：' + currentProduct.clue;
            clueEl.hidden = false;
          }
        });
      }
      if (openBtn) openBtn.addEventListener('click', enterOpeningPhase);
      if (againBtn) {
        againBtn.addEventListener('click', function () {
          playTap(440);
          enterSelectPhase();
        });
      }

      swatchBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          setFinish(btn.dataset.finish);
          playTap(560);
        });
      });

      if (cardFrameEl) cardFrameEl.addEventListener('click', openCardLightbox);
      if (zoomCardBtn) zoomCardBtn.addEventListener('click', openCardLightbox);
      if (lightboxClose) {
        lightboxClose.addEventListener('click', function () { lightbox.hidden = true; });
      }
      if (lightbox) {
        lightbox.addEventListener('click', function (e) {
          if (e.target === lightbox) lightbox.hidden = true;
        });
      }

      // 點擊選盒（CSS 3D 盲盒直接監聽）
      cssBoxes.forEach(function (b) {
        b.el.addEventListener('click', function (e) {
          if (phase === 'SELECT' && dragMoved < 10) {
            e.stopPropagation();
            enterInspectPhase(b.index);
          }
        });
      });

      // 點擊 3D 浮動小籤卡放大檢視
      cssCardWrap.addEventListener('click', function (e) {
        if (phase === 'REVEAL' && dragMoved < 10) {
          e.stopPropagation();
          playTap(600);
          openCardLightbox();
        }
      });

      // 全舞台拖曳旋轉（INSPECT 旋轉 3D 外盒；REVEAL 旋轉 Three.js 3D 公仔）
      wrap.addEventListener('pointerdown', function (e) {
        isDragging = true;
        dragMoved = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        if (phase === 'INSPECT' || phase === 'REVEAL') {
          wrap.classList.add('dragging');
        }
      });

      window.addEventListener('pointermove', function (e) {
        if (!isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        lastX = e.clientX;
        lastY = e.clientY;

        if (phase === 'INSPECT') {
          targetRotY += dx * 0.012;
          targetRotX = Math.max(-1.1, Math.min(1.1, targetRotX - dy * 0.01));
        } else if (phase === 'REVEAL') {
          targetRotY += dx * 0.012;
          targetRotX = Math.max(-0.55, Math.min(0.65, targetRotX + dy * 0.008));
        }
      });

      window.addEventListener('pointerup', function () {
        isDragging = false;
        wrap.classList.remove('dragging');
      });

      window.addEventListener('pointercancel', function () {
        isDragging = false;
        wrap.classList.remove('dragging');
      });

      /* ---------------------------------------------------------------------
       * 13. 響應式畫布與主動畫迴圈
       * --------------------------------------------------------------------- */
      function onResize() {
        const w = wrap.clientWidth || 640;
        const h = wrap.clientHeight || 420;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
      window.addEventListener('resize', onResize);
      if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(onResize).observe(wrap);
      }
      onResize();

      let lastTime = performance.now();
      const camLook = new THREE.Vector3(0, 0, 0);
      const RAD2DEG = 180 / Math.PI;

      function applyBoxTransform(b) {
        b.el.style.transform =
          'translate3d(' + b.x.toFixed(1) + 'px, ' + b.y.toFixed(1) + 'px, ' + b.z.toFixed(1) + 'px) ' +
          'rotateX(' + b.rx.toFixed(2) + 'deg) ' +
          'rotateY(' + b.ry.toFixed(2) + 'deg) ' +
          'rotateZ(' + b.rz.toFixed(2) + 'deg) ' +
          'scale3d(' + b.scale.toFixed(3) + ', ' + b.scale.toFixed(3) + ', ' + b.scale.toFixed(3) + ')';
      }

      function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const wrapW = wrap.clientWidth || 640;
        const wrapH = wrap.clientHeight || 420;
        const isNarrow = wrapW < 640;

        if (phase === 'SELECT') {
          const trayScale = Math.min(1.0, (wrapW - 44) / 620, (wrapH - 80) / 370);
          cssWorld.style.transform = 'scale3d(' + trayScale.toFixed(3) + ', ' + trayScale.toFixed(3) + ', ' + trayScale.toFixed(3) + ')';

          cssBoxes.forEach(function (b, idx) {
            const hov = idx === hoveredBoxIdx;
            const fy = b.home.y + Math.sin(now * 0.0022 + idx * 0.9) * 5 - (hov ? 20 : 0);
            b.x += (b.home.x - b.x) * 0.14;
            b.y += (fy - b.y) * 0.16;
            b.z += ((b.home.z + (hov ? 24 : 0)) - b.z) * 0.14;
            b.scale += ((hov ? 1.07 : 1.0) - b.scale) * 0.14;
            b.ry += ((b.home.ry + (hov ? Math.sin(now * 0.004) * 10 : 0)) - b.ry) * 0.12;
            b.rx += (-16 - b.rx) * 0.12;
            b.rz += (0 - b.rz) * 0.14;
            applyBoxTransform(b);
          });
        } else if (phase === 'INSPECT') {
          const inspectScale = Math.min(1.18, (wrapH - 110) / 260, (wrapW - 80) / 220);
          cssWorld.style.transform = 'scale3d(' + inspectScale.toFixed(3) + ', ' + inspectScale.toFixed(3) + ', ' + inspectScale.toFixed(3) + ')';

          curRotY += (targetRotY - curRotY) * 0.15;
          curRotX += (targetRotX - curRotX) * 0.15;

          let sx = 0, srz = 0;
          if (shakeTimer > 0) {
            shakeTimer = Math.max(0, shakeTimer - dt);
            const amp = shakeTimer / 0.7;
            sx = Math.sin(now * 0.055) * 24 * amp;
            srz = Math.sin(now * 0.055) * 14 * amp;
          }

          cssBoxes.forEach(function (b, idx) {
            if (idx === selectedBoxIdx) {
              b.x += (sx - b.x) * 0.22;
              b.y += ((Math.sin(now * 0.0028) * 5 - 8) - b.y) * 0.16;
              b.z += (40 - b.z) * 0.16;
              b.scale += (1.0 - b.scale) * 0.14;
              b.rx = curRotX * RAD2DEG;
              b.ry = curRotY * RAD2DEG;
              b.rz = srz;
              applyBoxTransform(b);
            } else if (b.el.style.display !== 'none') {
              b.y += (340 - b.y) * 0.14;
              b.scale += (0.02 - b.scale) * 0.18;
              applyBoxTransform(b);
              if (b.scale < 0.06) b.el.style.display = 'none';
            }
          });
        } else if (phase === 'OPENING') {
          openProgress = Math.min(1, openProgress + dt * 0.52);
          const openScale = Math.min(1.12, (wrapH - 110) / 260, (wrapW - 80) / 220);
          cssWorld.style.transform = 'scale3d(' + openScale.toFixed(3) + ', ' + openScale.toFixed(3) + ', ' + openScale.toFixed(3) + ')';

          camera.position.lerp(new THREE.Vector3(0.05, 0.85, isNarrow ? 5.6 : 4.9), 0.08);
          camLook.lerp(new THREE.Vector3(0.05, 0.08, 0), 0.08);
          camera.lookAt(camLook);

          const sel = cssBoxes[selectedBoxIdx];
          if (sel) {
            curRotY += (targetRotY - curRotY) * 0.14;
            curRotX += (targetRotX - curRotX) * 0.14;
            sel.rx = curRotX * RAD2DEG;
            sel.ry = curRotY * RAD2DEG;
            sel.rz = 0;

            // 0.00~0.28：撕拉條向右飛脫
            if (openProgress < 0.28) {
              const t = openProgress / 0.28;
              sel.tearStrip.style.transform =
                'translate3d(' + (t * 210).toFixed(1) + 'px, 0px, ' + (HD + 1.5 + t * 40).toFixed(1) + 'px) rotateZ(' + (-t * 32).toFixed(1) + 'deg)';
              sel.tearStrip.style.opacity = String(1 - t);
            } else {
              sel.tearStrip.style.display = 'none';
            }

            // 0.20~0.56：頂蓋向後掀開 125°（90deg -> 215deg）
            if (openProgress >= 0.20) {
              const tLid = Math.min(1, (openProgress - 0.20) / 0.36);
              const ease = 1 - Math.pow(1 - tLid, 3);
              sel.lidPivot.style.transform = 'translateZ(-' + HD + 'px) rotateX(' + (90 + ease * 125).toFixed(1) + 'deg)';
            }

            // 0.40：桃花與金光粒子爆發
            if (openProgress >= 0.40 && !burstFired) {
              burstFired = true;
              spawnParticles(currentProduct.isSecret);
            }

            // 0.40~1.00：外盒下沉縮退，3D 實物公仔與 3D 小籤卡同步升起
            if (openProgress >= 0.40) {
              const tRise = Math.min(1, (openProgress - 0.40) / 0.60);
              const ease = 1 - Math.pow(1 - tRise, 3);
              sel.y = -8 + ease * 340;
              sel.scale = Math.max(0.02, 1 - ease * 0.92);
              if (tRise > 0.92) sel.el.style.display = 'none';

              const figX = isNarrow ? -0.52 : -0.78;
              figurePivot.scale.setScalar(Math.max(0.01, ease));
              figurePivot.position.set(figX * ease, -0.35 + ease * 0.45, 0);
              figurePivot.rotation.y = ease * Math.PI * 2;
              pedestal.position.set(figX * ease, -1.16, 0);
              pedestal.scale.setScalar(Math.max(0.01, ease));

              const cardTargetX = isNarrow ? Math.min(wrapW * 0.23, 105) : Math.min(wrapW * 0.19, 170);
              const cardScale = Math.min(0.86, (wrapH - 145) / 310, (wrapW * 0.40) / 185);
              const cS = Math.max(0.01, (cardScale / openScale) * ease);
              cssCardWrap.style.transform =
                'translate3d(' + (cardTargetX * ease / openScale).toFixed(1) + 'px, ' + ((120 * (1 - ease) + 12) / openScale).toFixed(1) + 'px, 20px) ' +
                'rotateY(' + (180 * (1 - ease) - 14 * ease).toFixed(1) + 'deg) ' +
                'scale3d(' + cS.toFixed(3) + ', ' + cS.toFixed(3) + ', ' + cS.toFixed(3) + ')';
            }
            applyBoxTransform(sel);
          }

          if (openProgress >= 1) {
            enterRevealPhase();
          }
        } else if (phase === 'REVEAL') {
          cssWorld.style.transform = 'scale3d(1, 1, 1)';

          const figX = isNarrow ? -0.55 : -0.78;
          camera.position.lerp(new THREE.Vector3(0.05, 0.78, isNarrow ? 5.65 : 4.85), 0.08);
          camLook.lerp(new THREE.Vector3(0.05, 0.06, 0), 0.08);
          camera.lookAt(camLook);

          if (!isDragging) targetRotY += dt * 0.45;
          curRotY += (targetRotY - curRotY) * 0.12;
          curRotX += (targetRotX - curRotX) * 0.12;

          figurePivot.position.x += (figX - figurePivot.position.x) * 0.12;
          pedestal.position.x += (figX - pedestal.position.x) * 0.12;
          figurePivot.position.y = 0.1 + Math.sin(now * 0.0025) * 0.04;
          figurePivot.rotation.set(curRotX, curRotY, 0);

          // 右側 3D 浮動立體小籤卡微幅搖曳（留出頂部安全邊距，完整顯示整張卡片）
          const cardX = isNarrow ? Math.min(wrapW * 0.23, 108) : Math.min(wrapW * 0.19, 175);
          const cardScale = Math.min(0.86, (wrapH - 145) / 310, (wrapW * 0.40) / 185);
          const floatY = 12 + Math.sin(now * 0.0022 + 1.2) * 7;
          const swayY = -14 + Math.sin(now * 0.0015) * 10;
          const swayX = 3 + Math.cos(now * 0.0017) * 3;
          cssCardWrap.style.transform =
            'translate3d(' + cardX.toFixed(1) + 'px, ' + floatY.toFixed(1) + 'px, 20px) ' +
            'rotateX(' + swayX.toFixed(2) + 'deg) ' +
            'rotateY(' + swayY.toFixed(2) + 'deg) ' +
            'scale3d(' + cardScale.toFixed(3) + ', ' + cardScale.toFixed(3) + ', ' + cardScale.toFixed(3) + ')';
        }

        // 更新開箱粒子物理
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          const u = p.userData;
          u.life += dt;
          u.vy -= 4.2 * dt;
          p.position.x += u.vx * dt;
          p.position.y += u.vy * dt;
          p.position.z += u.vz * dt;
          p.rotation.x += u.rx * dt;
          p.rotation.y += u.ry * dt;
          p.material.opacity = Math.max(0, 1 - u.life / u.maxLife);
          if (u.life >= u.maxLife) {
            particleGroup.remove(p);
            p.geometry.dispose();
            p.material.dispose();
            particles.splice(i, 1);
          }
        }

        renderer.render(scene, camera);
      }

      setFinish('wood');
      enterSelectPhase();
      requestAnimationFrame(animate);
    } catch (err) {
      console.error('3D 拆盲盒初始化失敗:', err);
    }
  }

  if (document.readyState === 'complete') {
    initBlindBox3D();
  } else {
    window.addEventListener('load', initBlindBox3D);
  }
})();
