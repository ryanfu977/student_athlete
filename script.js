/* =========================================================
 * 深轨未来 · 不止于赛场 — 互动叙事引擎
 * 功能：双起点分支、阶段现实预知对比、上一步回溯、本地存档、
 *       五维雷达图、9大未来路径全景图鉴、离线安全PNG成长卡片导出
 * ========================================================= */

(() => {
  const DATA = window.GAME_DATA;
  const STORAGE_KEY = 'shengui_future_save_v2';
  const BASE_STAT = 2;
  const MAX_STAT_DISPLAY = 14;

  const $ = (sel) => document.querySelector(sel);
  const el = {
    ambientBg: $('#ambientBg'),
    brandHome: $('#brandHome'),
    progressWrap: $('#progressWrap'),
    chapterLabel: $('#chapterLabel'),
    progressFill: $('#progressFill'),
    stepCounter: $('#stepCounter'),
    backBtn: $('#backBtn'),
    openAtlasBtn: $('#openAtlasBtn'),
    resetBtn: $('#resetBtn'),

    startScreen: $('#startScreen'),
    originGrid: $('#originGrid'),
    resumeBanner: $('#resumeBanner'),
    resumeMeta: $('#resumeMeta'),
    resumeBtn: $('#resumeBtn'),
    heroAtlasBtn: $('#heroAtlasBtn'),
    heroRefBtn: $('#heroRefBtn'),

    storyScreen: $('#storyScreen'),
    sceneFrame: $('#sceneFrame'),
    sceneImg: $('#sceneImg'),
    sceneStagePill: $('#sceneStagePill'),
    sceneLocPill: $('#sceneLocPill'),
    hudOriginTag: $('#hudOriginTag'),
    hudGrid: $('#hudGrid'),
    sceneTitle: $('#sceneTitle'),
    sceneNarrative: $('#sceneNarrative'),
    choicesList: $('#choicesList'),

    foresightOverlay: $('#foresightOverlay'),
    foresightHeadline: $('#foresightHeadline'),
    foresightChosen: $('#foresightChosen'),
    foresightDeltas: $('#foresightDeltas'),
    foresightGain: $('#foresightGain'),
    foresightRisk: $('#foresightRisk'),
    foresightTip: $('#foresightTip'),
    rethinkBtn: $('#rethinkBtn'),
    continueBtn: $('#continueBtn'),

    endingScreen: $('#endingScreen'),
    endingArchetypeEn: $('#endingArchetypeEn'),
    endingArchetypeName: $('#endingArchetypeName'),
    endingArchetypeBadge: $('#endingArchetypeBadge'),
    endingArchetypeSummary: $('#endingArchetypeSummary'),
    endingOutro: $('#endingOutro'),
    radarWrap: $('#radarWrap'),
    radarLegend: $('#radarLegend'),
    spotlightCard: $('#spotlightCard'),
    altMatchesGrid: $('#altMatchesGrid'),
    endingCareersGrid: $('#endingCareersGrid'),
    journeyTimeline: $('#journeyTimeline'),
    downloadCardBtn: $('#downloadCardBtn'),
    switchOriginBtn: $('#switchOriginBtn'),
    replaySameBtn: $('#replaySameBtn'),
    endingRefBtn: $('#endingRefBtn'),
    disclaimerBox: $('#disclaimerBox'),

    atlasModal: $('#atlasModal'),
    atlasModalGrid: $('#atlasModalGrid'),
    careerDetailModal: $('#careerDetailModal'),
    detailImg: $('#detailImg'),
    detailCat: $('#detailCat'),
    detailTitle: $('#detailTitle'),
    detailTagline: $('#detailTagline'),
    detailDesc: $('#detailDesc'),
    detailPrepList: $('#detailPrepList'),
    detailReality: $('#detailReality'),

    refModal: $('#refModal'),
    refDisclaimer: $('#refDisclaimer'),
    refList: $('#refList'),
    shareCanvas: $('#shareCanvas')
  };

  let state = createFreshState();
  let pendingOptionIndex = null;
  let lastEndingResult = null;
  let activeSpotlightId = null;

  function createFreshState(originId = null) {
    return {
      screen: 'start', // 'start' | 'story' | 'ending'
      originId,
      stepIndex: 0,
      stats: {
        academic: BASE_STAT,
        selfMgmt: BASE_STAT,
        awareness: BASE_STAT,
        support: BASE_STAT,
        athletic: BASE_STAT
      },
      tags: originId ? [`origin_${originId}`] : [],
      history: []
    };
  }

  function safeReadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.originId || !parsed.stats) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function safeWriteSave() {
    try {
      if (state.screen === 'start') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 隐私浏览或受限环境静默忽略
    }
  }

  function safeClearSave() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function setAmbient(imgPath) {
    if (el.ambientBg && imgPath) {
      el.ambientBg.style.backgroundImage = `url('${imgPath}')`;
    }
  }

  const preloadedSet = new Set();
  function preloadOne(src) {
    if (!src || preloadedSet.has(src)) return;
    preloadedSet.add(src);
    const img = new Image();
    img.src = src;
  }

  function preloadImages() {
    // 移动端/微信按需省流预加载：首屏仅预加载开场与两条起点配图
    ['sample/1.jpeg', 'sample/2.jpeg', 'sample/Gemini_Generated_Image_ty45aty45aty45at.jpeg'].forEach(preloadOne);
  }

  /* =========================================================
   * 界面切换
   * ========================================================= */
  function showScreen(name) {
    state.screen = name;
    el.startScreen.hidden = name !== 'start';
    el.storyScreen.hidden = name !== 'story';
    el.endingScreen.hidden = name !== 'ending';
    el.progressWrap.hidden = name !== 'story';
    el.backBtn.hidden = name !== 'story' || state.stepIndex === 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* =========================================================
   * 开场页渲染
   * ========================================================= */
  function renderStartScreen() {
    setAmbient('sample/1.jpeg');
    el.originGrid.innerHTML = DATA.origins
      .map(
        (o) => `
        <button class="origin-card" type="button" data-origin="${o.id}">
          <div class="origin-thumb">
            <img src="${o.img}" alt="${o.title}" />
            <span class="origin-badge">${o.badge}</span>
          </div>
          <div class="origin-content">
            <h3>${o.title}</h3>
            <p>${o.summary}</p>
            <div class="origin-bottom">
              <div class="tag-row">
                ${o.tags.map((t) => `<span class="mini-tag">${t}</span>`).join('')}
              </div>
              <span class="origin-cta">选择此起点 →</span>
            </div>
          </div>
        </button>
      `
      )
      .join('');

    el.originGrid.querySelectorAll('.origin-card').forEach((btn) => {
      btn.addEventListener('click', () => startJourney(btn.dataset.origin));
    });

    const saved = safeReadSave();
    if (saved && saved.screen === 'story') {
      const originObj = DATA.origins.find((o) => o.id === saved.originId);
      el.resumeMeta.textContent = `${originObj ? originObj.title : '成长旅程'} · 上次停留在第 ${saved.stepIndex + 1} / 9 幕`;
      el.resumeBanner.hidden = false;
    } else if (saved && saved.screen === 'ending') {
      const originObj = DATA.origins.find((o) => o.id === saved.originId);
      el.resumeMeta.textContent = `${originObj ? originObj.title : '成长旅程'} · 已生成终章报告，点击可回看`;
      el.resumeBanner.hidden = false;
    } else {
      el.resumeBanner.hidden = true;
    }

    showScreen('start');
  }

  function startJourney(originId) {
    state = createFreshState(originId);
    state.screen = 'story';
    pendingOptionIndex = null;
    safeWriteSave();
    renderScene();
  }

  /* =========================================================
   * 剧情主舞台渲染
   * ========================================================= */
  function getCurrentScenes() {
    return DATA.getScenes(state.originId, new Set(state.tags));
  }

  function renderHud(lastDeltas = null) {
    const originObj = DATA.origins.find((o) => o.id === state.originId);
    el.hudOriginTag.textContent = originObj ? originObj.title : '';

    el.hudGrid.innerHTML = DATA.attributes
      .map((attr) => {
        const val = Math.max(0, state.stats[attr.key] || 0);
        const pct = Math.min(100, Math.round((val / MAX_STAT_DISPLAY) * 100));
        const delta = lastDeltas && lastDeltas[attr.key] ? lastDeltas[attr.key] : 0;
        const pulseCls = delta > 0 ? 'pulse-up' : delta < 0 ? 'pulse-down' : '';
        const deltaHtml =
          delta !== 0
            ? `<span class="hud-delta-pop ${delta > 0 ? 'pos' : 'neg'}">${delta > 0 ? '+' : ''}${delta}</span>`
            : '';
        return `
          <div class="hud-item ${pulseCls}" title="${attr.label}：${attr.desc}">
            ${deltaHtml}
            <div class="hud-item-top">
              <span class="hud-label">${attr.label}</span>
              <span class="hud-val">${val}</span>
            </div>
            <div class="hud-bar">
              <div class="hud-bar-fill" style="width:${pct}%;background:${attr.color}"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderScene(lastDeltas = null) {
    const scenes = getCurrentScenes();
    const total = scenes.length;
    if (state.stepIndex >= total) {
      renderEnding();
      return;
    }

    const scene = scenes[state.stepIndex];
    showScreen('story');

    el.chapterLabel.textContent = scene.stage;
    el.stepCounter.textContent = `${state.stepIndex + 1} / ${total}`;
    el.progressFill.style.width = `${Math.round(((state.stepIndex + 1) / total) * 100)}%`;
    el.backBtn.hidden = state.stepIndex === 0;

    el.sceneFrame.classList.add('switching');
    setTimeout(() => {
      el.sceneImg.src = scene.img;
      el.sceneImg.alt = scene.title;
      el.sceneFrame.classList.remove('switching');
    }, 110);

    setAmbient(scene.img);
    el.sceneStagePill.textContent = scene.stage;
    el.sceneLocPill.textContent = scene.location;
    el.sceneTitle.textContent = scene.title;
    el.sceneNarrative.textContent = scene.narrative;

    renderHud(lastDeltas);

    el.choicesList.innerHTML = scene.options
      .map(
        (opt, idx) => `
        <button class="choice-btn" type="button" data-idx="${idx}">
          <span class="choice-letter">${String.fromCharCode(65 + idx)}</span>
          <span class="choice-text">
            <strong>${opt.title}</strong>
            <small>${opt.sub}</small>
          </span>
        </button>
      `
      )
      .join('');

    el.choicesList.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => openForesight(Number(btn.dataset.idx)));
    });

    // 预加载下一幕配图，切换丝滑又不浪费微信流量
    const nextScene = scenes[state.stepIndex + 1];
    if (nextScene && nextScene.img) preloadOne(nextScene.img);
  }

  /* =========================================================
   * 阶段现实预知弹窗（允许先看收获与挑战，再决定是否提交或换选对比）
   * ========================================================= */
  function openForesight(optionIndex) {
    const scenes = getCurrentScenes();
    const scene = scenes[state.stepIndex];
    const opt = scene.options[optionIndex];
    if (!opt) return;

    pendingOptionIndex = optionIndex;
    const letter = String.fromCharCode(65 + optionIndex);

    el.foresightHeadline.textContent = opt.foresight.headline;
    el.foresightChosen.textContent = `你的选择 ${letter}：${opt.title}`;
    el.foresightGain.textContent = opt.foresight.gain;
    el.foresightRisk.textContent = opt.foresight.risk;
    el.foresightTip.textContent = opt.foresight.tip;

    const attrMap = Object.fromEntries(DATA.attributes.map((a) => [a.key, a.label]));
    const chips = Object.entries(opt.effects || {})
      .filter(([, v]) => v !== 0)
      .map(([k, v]) => {
        const cls = v > 0 ? 'pos' : 'neg';
        return `<span class="delta-chip ${cls}">${attrMap[k] || k} ${v > 0 ? '+' : ''}${v}</span>`;
      });
    el.foresightDeltas.innerHTML = chips.join('');

    const isLast = state.stepIndex === scenes.length - 1;
    el.continueBtn.textContent = isLast ? '进入终章：解锁我的成长报告 →' : '带着这个选择继续前行 →';
    el.foresightOverlay.hidden = false;
  }

  function closeForesight() {
    pendingOptionIndex = null;
    el.foresightOverlay.hidden = true;
  }

  function commitPendingChoice() {
    if (pendingOptionIndex === null) return;
    const scenes = getCurrentScenes();
    const scene = scenes[state.stepIndex];
    const opt = scene.options[pendingOptionIndex];

    const snapshotStats = { ...state.stats };
    const snapshotTags = [...state.tags];

    // 记录足迹
    state.history.push({
      step: state.stepIndex + 1,
      sceneId: scene.id,
      stage: scene.stage,
      title: scene.title,
      optionIndex: pendingOptionIndex,
      optionTitle: opt.title,
      headline: opt.foresight.headline,
      effects: { ...opt.effects },
      tag: opt.tag,
      snapshotStats,
      snapshotTags
    });

    // 更新属性（不低于 0）
    Object.entries(opt.effects || {}).forEach(([k, v]) => {
      state.stats[k] = Math.max(0, (state.stats[k] || 0) + v);
    });
    if (opt.tag && !state.tags.includes(opt.tag)) {
      state.tags.push(opt.tag);
    }

    const deltas = { ...opt.effects };
    closeForesight();
    state.stepIndex += 1;

    if (state.stepIndex >= scenes.length) {
      state.screen = 'ending';
      safeWriteSave();
      renderEnding();
    } else {
      safeWriteSave();
      renderScene(deltas);
    }
  }

  function stepBack() {
    if (state.stepIndex <= 0 || state.history.length === 0) return;
    const prev = state.history.pop();
    state.stats = { ...prev.snapshotStats };
    state.tags = [...prev.snapshotTags];
    state.stepIndex = Math.max(0, state.stepIndex - 1);
    safeWriteSave();
    renderScene();
  }

  /* =========================================================
   * 终章计算与渲染（阶段成长画像 + 雷达图 + 9 大职业匹配）
   * ========================================================= */
  function evaluateEnding() {
    const s = state.stats;
    const tagSet = new Set(state.tags);

    // 1) 14 岁阶段成长画像
    const archCandidates = [
      { id: 'planner', score: (s.academic + s.selfMgmt) / 2 + 0.05 },
      { id: 'explorer', score: s.awareness + 0.04 },
      { id: 'connector', score: s.support + 0.03 },
      { id: 'striker', score: s.athletic }
    ];
    archCandidates.sort((a, b) => b.score - a.score);
    const archetype = DATA.archetypes[archCandidates[0].id];

    // 2) 9 大职业路径契合度排序
    const rankedCareers = DATA.careers
      .map((c) => ({
        ...c,
        rawScore: Number(c.score(s, tagSet).toFixed(2))
      }))
      .sort((a, b) => b.rawScore - a.rawScore);

    return { archetype, rankedCareers };
  }

  function buildRadarSvg(stats) {
    const attrs = DATA.attributes;
    const cx = 140;
    const cy = 136;
    const maxR = 88;
    const count = attrs.length;

    const pointAt = (idx, ratio) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / count;
      return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
    };

    // 网格环
    const rings = [0.25, 0.5, 0.75, 1]
      .map((r) => {
        const pts = attrs.map((_, i) => pointAt(i, r).map((n) => n.toFixed(1)).join(',')).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="rgba(245,242,234,0.14)" stroke-width="1" />`;
      })
      .join('');

    // 轴线
    const axes = attrs
      .map((_, i) => {
        const [x, y] = pointAt(i, 1);
        return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(245,242,234,0.16)" stroke-width="1" />`;
      })
      .join('');

    // 玩家多边形
    const dataPts = attrs
      .map((a, i) => {
        const ratio = Math.min(1, Math.max(0.14, (stats[a.key] || 0) / MAX_STAT_DISPLAY));
        return pointAt(i, ratio);
      });
    const polyStr = dataPts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');

    const dots = dataPts
      .map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${attrs[i].color}" stroke="#0c0f0e" stroke-width="1.5" />`)
      .join('');

    // 轴文字标签
    const labels = attrs
      .map((a, i) => {
        const [x, y] = pointAt(i, 1.24);
        const anchor = Math.abs(x - cx) < 12 ? 'middle' : x > cx ? 'start' : 'end';
        return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" fill="#e9e5db" font-size="11.5" font-weight="700" text-anchor="${anchor}">${a.label}</text>`;
      })
      .join('');

    return `
      <svg viewBox="0 0 280 272" role="img" aria-label="五维成长能力雷达图">
        ${rings}
        ${axes}
        <polygon points="${polyStr}" fill="rgba(216,255,67,0.22)" stroke="#d8ff43" stroke-width="2.2" />
        ${dots}
        ${labels}
      </svg>
    `;
  }

  function renderSpotlight(career, rankLabel) {
    activeSpotlightId = career.id;
    setAmbient(career.img);

    el.spotlightCard.innerHTML = `
      <div class="spotlight-media">
        <img src="${career.img}" alt="${career.title}" />
        <span class="spotlight-rank">${rankLabel}</span>
      </div>
      <div class="spotlight-info">
        <span class="spotlight-cat">${career.category} · ENDING ${career.num}</span>
        <h4 class="spotlight-title">${career.title}</h4>
        <p class="spotlight-tagline">${career.tagline}</p>
        <p class="spotlight-why">${career.whyMatch} ${career.desc}</p>
        <div class="prep-box">
          <h4>🧭 通往这条路，12–15 岁可以提前准备什么？</h4>
          <ul>
            ${career.prepSteps.map((step) => `<li>${step}</li>`).join('')}
          </ul>
        </div>
        <div class="reality-callout">${career.realityCheck}</div>
      </div>
    `;

    el.altMatchesGrid.querySelectorAll('.alt-match-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.careerId === career.id);
    });
  }

  function renderEnding() {
    showScreen('ending');
    lastEndingResult = evaluateEnding();
    const { archetype, rankedCareers } = lastEndingResult;
    const top3 = rankedCareers.slice(0, 3);
    const topIds = new Set(top3.map((c) => c.id));

    el.endingArchetypeEn.textContent = `CHAPTER 1 ARCHETYPE · ${archetype.en}`;
    el.endingArchetypeName.textContent = archetype.name;
    el.endingArchetypeBadge.textContent = archetype.badge;
    el.endingArchetypeSummary.textContent = archetype.summary;
    el.endingOutro.textContent = DATA.meta.unifiedOutro;

    el.radarWrap.innerHTML = buildRadarSvg(state.stats);
    el.radarLegend.innerHTML = DATA.attributes
      .map(
        (a) => `
        <div class="radar-legend-item">
          <span><i class="radar-dot" style="background:${a.color}"></i>${a.label}</span>
          <strong>${state.stats[a.key] || 0}</strong>
        </div>
      `
      )
      .join('');

    // 备选 Top 3 快捷切换条
    const rankLabels = ['最契合你 · TOP 1', '高潜力方向 · TOP 2', '延伸可能 · TOP 3'];
    el.altMatchesGrid.innerHTML = top3
      .map(
        (c, i) => `
        <button class="alt-match-btn ${i === 0 ? 'active' : ''}" type="button" data-career-id="${c.id}" data-rank="${rankLabels[i]}">
          <img src="${c.img}" alt="${c.title}" />
          <div class="alt-match-meta">
            <span>${rankLabels[i]}</span>
            <strong>${c.title}</strong>
          </div>
        </button>
      `
      )
      .join('');

    el.altMatchesGrid.querySelectorAll('.alt-match-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = top3.find((c) => c.id === btn.dataset.careerId);
        if (found) renderSpotlight(found, btn.dataset.rank);
      });
    });

    renderSpotlight(top3[0], rankLabels[0]);

    // 全部 9 大职业图鉴（按编号 01~09 整齐展示，高亮匹配项）
    renderCareerGrid(el.endingCareersGrid, top3[0].id, topIds);

    // 成长足迹时间轴
    el.journeyTimeline.innerHTML = state.history
      .map(
        (h) => `
        <li class="timeline-item">
          <div class="timeline-step">STEP 0${h.step} · ${h.stage}</div>
          <strong>${h.title}</strong>
          <p class="timeline-choice">选择：${h.optionTitle}</p>
          <p class="timeline-note">回响：${h.headline}</p>
        </li>
      `
      )
      .join('');

    // 切换身份按钮文案
    const otherOrigin = DATA.origins.find((o) => o.id !== state.originId);
    if (otherOrigin) {
      el.switchOriginBtn.textContent = `⇄ 换条路体验：${otherOrigin.title}`;
      el.switchOriginBtn.dataset.targetOrigin = otherOrigin.id;
    }

    el.disclaimerBox.textContent = DATA.meta.disclaimer;
  }

  /* =========================================================
   * 9 大职业图鉴网格 & 深度详情弹窗
   * ========================================================= */
  function renderCareerGrid(container, top1Id = null, topIds = new Set()) {
    container.innerHTML = DATA.careers
      .map((c) => {
        const isTop1 = c.id === top1Id;
        const isTop3 = topIds.has(c.id);
        const badgeText = isTop1 ? '★ 本次最契合' : isTop3 ? '✦ 高潜力方向' : `方向 ${c.num}`;
        const badgeCls = isTop1 || isTop3 ? 'tile-badge match' : 'tile-badge';
        return `
          <button class="career-tile ${isTop3 ? 'is-top' : ''}" type="button" data-career-id="${c.id}">
            <div class="career-tile-img">
              <img src="${c.img}" alt="${c.title}" loading="lazy" />
              <span class="${badgeCls}">${badgeText}</span>
            </div>
            <div class="career-tile-body">
              <span>${c.category}</span>
              <strong>${c.title}</strong>
              <small>${c.tagline}</small>
            </div>
          </button>
        `;
      })
      .join('');

    container.querySelectorAll('.career-tile').forEach((tile) => {
      tile.addEventListener('click', () => openCareerDetail(tile.dataset.careerId));
    });
  }

  function openAtlasModal() {
    const top1Id = lastEndingResult ? lastEndingResult.rankedCareers[0].id : null;
    const topIds = lastEndingResult
      ? new Set(lastEndingResult.rankedCareers.slice(0, 3).map((c) => c.id))
      : new Set();
    renderCareerGrid(el.atlasModalGrid, top1Id, topIds);
    el.atlasModal.hidden = false;
  }

  function openCareerDetail(careerId) {
    const c = DATA.careers.find((item) => item.id === careerId);
    if (!c) return;
    el.detailImg.src = c.img;
    el.detailImg.alt = c.title;
    el.detailCat.textContent = `${c.category} · ${c.en}`;
    el.detailTitle.textContent = c.title;
    el.detailTagline.textContent = c.tagline;
    el.detailDesc.textContent = c.desc;
    el.detailPrepList.innerHTML = c.prepSteps.map((s) => `<li>${s}</li>`).join('');
    el.detailReality.textContent = c.realityCheck;
    el.careerDetailModal.hidden = false;
  }

  function openRefModal() {
    el.refDisclaimer.textContent = DATA.meta.disclaimer;
    el.refList.innerHTML = DATA.references
      .map(
        (r) => `
        <div class="ref-item">
          <strong>${r.title}</strong>
          <p class="ref-apa">${r.apa}</p>
          <p class="ref-takeaway">${r.takeaway}</p>
        </div>
      `
      )
      .join('');
    el.refModal.hidden = false;
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.hidden = true;
  }

  /* =========================================================
   * 离线安全 PNG 成长分享卡片（纯矢量绘制，file:// 协议零跨域报错）
   * ========================================================= */
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const chars = Array.from(text);
    let line = '';
    let curY = y;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = chars[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
    return curY + lineHeight;
  }

  function downloadShareCard() {
    if (!lastEndingResult) return;
    const { archetype, rankedCareers } = lastEndingResult;
    const primary = rankedCareers.find((c) => c.id === activeSpotlightId) || rankedCareers[0];
    const alts = rankedCareers.filter((c) => c.id !== primary.id).slice(0, 2);
    const originObj = DATA.origins.find((o) => o.id === state.originId);

    const canvas = el.shareCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    // 背景渐变
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0d1210');
    bgGrad.addColorStop(0.55, '#131b17');
    bgGrad.addColorStop(1, '#0b0e0d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 顶部霓虹装饰条
    ctx.fillStyle = '#d8ff43';
    ctx.fillRect(0, 0, W, 12);

    // 边框线
    ctx.strokeStyle = 'rgba(245, 242, 234, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 52, W - 96, H - 104);

    // 品牌抬头
    ctx.fillStyle = '#d8ff43';
    ctx.font = '900 40px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('深轨未来', 86, 126);
    ctx.fillStyle = '#f5f2ea';
    ctx.font = '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('· 不止于赛场', 260, 124);

    ctx.fillStyle = '#9b978c';
    ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`成长起点：${originObj ? originObj.title : '青少年运动员'}`, 86, 168);

    // 阶段画像区
    ctx.fillStyle = '#d8ff43';
    ctx.font = '700 20px monospace';
    ctx.fillText(`14 岁成长画像 · ${archetype.en}`, 86, 248);

    ctx.fillStyle = '#f5f2ea';
    ctx.font = '900 68px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(archetype.name, 86, 328);

    ctx.fillStyle = '#d5d0c4';
    ctx.font = '400 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    const nextY = wrapCanvasText(ctx, archetype.summary, 86, 384, 540, 40);

    // 右侧矢量五维雷达图
    const cx = 820;
    const cy = 360;
    const maxR = 148;
    const attrs = DATA.attributes;
    const pt = (i, r) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / attrs.length;
      return [cx + Math.cos(a) * maxR * r, cy + Math.sin(a) * maxR * r];
    };

    [0.33, 0.66, 1].forEach((ring) => {
      ctx.beginPath();
      attrs.forEach((_, i) => {
        const [x, y] = pt(i, ring);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.strokeStyle = 'rgba(245,242,234,0.18)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    ctx.beginPath();
    attrs.forEach((a, i) => {
      const ratio = Math.min(1, Math.max(0.16, (state.stats[a.key] || 0) / MAX_STAT_DISPLAY));
      const [x, y] = pt(i, ratio);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(216,255,67,0.24)';
    ctx.fill();
    ctx.strokeStyle = '#d8ff43';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    attrs.forEach((a, i) => {
      const [x, y] = pt(i, 1.24);
      ctx.fillStyle = a.color;
      ctx.fillText(`${a.label} ${state.stats[a.key] || 0}`, x, y + 6);
    });
    ctx.textAlign = 'left';

    // 主契合职业卡片
    const cardY = Math.max(585, nextY + 34);
    ctx.fillStyle = 'rgba(216,255,67,0.08)';
    ctx.strokeStyle = 'rgba(216,255,67,0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(86, cardY, W - 172, 330);
    ctx.strokeRect(86, cardY, W - 172, 330);

    ctx.fillStyle = '#d8ff43';
    ctx.font = '700 21px monospace';
    ctx.fillText(`FUTURE MATCH · ${primary.category}`, 120, cardY + 52);

    ctx.fillStyle = '#f5f2ea';
    ctx.font = '900 44px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(primary.title, 120, cardY + 112);

    ctx.fillStyle = '#d8ff43';
    ctx.font = '600 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(primary.tagline, 120, cardY + 158);

    ctx.fillStyle = '#d5d0c4';
    ctx.font = '400 23px "PingFang SC", "Microsoft YaHei", sans-serif';
    wrapCanvasText(ctx, `关键准备：${primary.prepSteps[0]}；${primary.prepSteps[1]}。`, 120, cardY + 210, W - 240, 36);

    // 备选方向
    const altY = cardY + 382;
    ctx.fillStyle = '#9b978c';
    ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('同样向你敞开的高潜力方向：', 86, altY);

    alts.forEach((c, idx) => {
      const bx = 86 + idx * 462;
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = 'rgba(245,242,234,0.18)';
      ctx.fillRect(bx, altY + 22, 444, 118);
      ctx.strokeRect(bx, altY + 22, 444, 118);
      ctx.fillStyle = '#60c5ff';
      ctx.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(c.category, bx + 22, altY + 58);
      ctx.fillStyle = '#f5f2ea';
      ctx.font = '800 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(c.title, bx + 22, altY + 102);
    });

    // 统一金句与免责声明
    ctx.fillStyle = '#f5f2ea';
    ctx.font = '700 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    wrapCanvasText(
      ctx,
      '“运动员的身份只是你的一部分，而不是你人生的全部。”',
      86,
      H - 220,
      W - 172,
      38
    );

    ctx.fillStyle = '#d8ff43';
    ctx.font = '700 22px monospace';
    ctx.fillText('YOUR FUTURE IS BIGGER THAN THE ARENA', 86, H - 156);

    ctx.fillStyle = '#8b877d';
    ctx.font = '400 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('深轨未来 · 青少年运动员生涯模拟体验（仅用于路径启发，非现实测评）', 86, H - 96);

    try {
      const link = document.createElement('a');
      link.download = `深轨未来_${archetype.name}_${primary.title}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      alert('当前浏览器暂不支持直接导出图片，你可以直接截屏保存这份成长报告！');
    }
  }

  /* =========================================================
   * 事件绑定
   * ========================================================= */
  function bindEvents() {
    el.brandHome.addEventListener('click', () => {
      closeForesight();
      renderStartScreen();
    });

    el.resetBtn.addEventListener('click', () => {
      closeForesight();
      safeClearSave();
      state = createFreshState();
      renderStartScreen();
    });

    el.backBtn.addEventListener('click', () => {
      closeForesight();
      stepBack();
    });

    el.resumeBtn.addEventListener('click', () => {
      const saved = safeReadSave();
      if (!saved) return;
      state = saved;
      if (state.screen === 'ending') renderEnding();
      else renderScene();
    });

    el.rethinkBtn.addEventListener('click', closeForesight);
    el.continueBtn.addEventListener('click', commitPendingChoice);

    el.openAtlasBtn.addEventListener('click', openAtlasModal);
    el.heroAtlasBtn.addEventListener('click', openAtlasModal);
    el.heroRefBtn.addEventListener('click', openRefModal);
    el.endingRefBtn.addEventListener('click', openRefModal);

    el.downloadCardBtn.addEventListener('click', downloadShareCard);

    el.switchOriginBtn.addEventListener('click', () => {
      const target = el.switchOriginBtn.dataset.targetOrigin || (state.originId === 'urban' ? 'rural' : 'urban');
      startJourney(target);
    });

    el.replaySameBtn.addEventListener('click', () => {
      startJourney(state.originId || 'urban');
    });

    // 关闭弹窗按钮与遮罩点击
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    [el.atlasModal, el.careerDetailModal, el.refModal].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });

    el.foresightOverlay.addEventListener('click', (e) => {
      if (e.target === el.foresightOverlay) closeForesight();
    });

    // 键盘快捷键（桌面端顺滑体验）
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!el.careerDetailModal.hidden) return (el.careerDetailModal.hidden = true);
        if (!el.atlasModal.hidden) return (el.atlasModal.hidden = true);
        if (!el.refModal.hidden) return (el.refModal.hidden = true);
        if (!el.foresightOverlay.hidden) return closeForesight();
        return;
      }

      if (!el.careerDetailModal.hidden || !el.atlasModal.hidden || !el.refModal.hidden) return;

      if (!el.foresightOverlay.hidden) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          commitPendingChoice();
        }
        return;
      }

      if (state.screen === 'story') {
        const key = e.key.toLowerCase();
        const idxMap = { a: 0, '1': 0, b: 1, '2': 1, c: 2, '3': 2 };
        if (key in idxMap) {
          openForesight(idxMap[key]);
        }
      }
    });
  }

  /* 启动 */
  bindEvents();
  preloadImages();
  renderStartScreen();
})();
