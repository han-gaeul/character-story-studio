(() => {
  const STORAGE_KEY = 'seonggyeok_studio_v1';
  const THEME_KEY = 'seonggyeok_studio_theme';
  const PALETTE = ['#2f6fed', '#e86b42', '#3d6b5e', '#9b59b6', '#d99316', '#c84b4b', '#16a085', '#5c6bc0'];

  const clone = (v) => JSON.parse(JSON.stringify(v));

  let state = loadInitialState();
  let ui = {
    activeCharId: state.characters[0]?.id || null,
    mode: 'questions', // questions | mindmap | timeline | relation | balance | story
    category: 'core',
    selectedQuestionId: window.STUDIO_QUESTIONS[0].id,
    inspectorTab: 'question', // question | character | summary
    search: '',
    mindmapCoreOnly: false,
    selectedRelId: state.relations[0]?.id || null,
    theme: localStorage.getItem(THEME_KEY) || 'light'
  };

  let undoStack = [];
  let redoStack = [];
  let saveTimer = null;

  function loadInitialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.characters) && parsed.characters.length > 0) {
          return parsed;
        }
      }
    } catch (_) {}
    return clone(window.DEFAULT_PROJECT);
  }

  function pushUndo() {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
    updateUndoButtons();
  }

  function scheduleSave() {
    const ind = document.getElementById('save-indicator');
    if (ind) ind.textContent = '저장 중...';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        if (ind) ind.textContent = '브라우저 자동 저장됨';
      } catch (_) {
        if (ind) ind.textContent = '저장 실패';
      }
    }, 200);
  }

  function commit(mutator, { recordUndo = true } = {}) {
    if (recordUndo) pushUndo();
    mutator(state);
    scheduleSave();
    render();
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(state));
    state = JSON.parse(undoStack.pop());
    ensureValidSelections();
    scheduleSave();
    render();
    showToast('실행 취소했습니다');
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(state));
    state = JSON.parse(redoStack.pop());
    ensureValidSelections();
    scheduleSave();
    render();
    showToast('다시 실행했습니다');
  }

  function ensureValidSelections() {
    if (!state.characters.some((c) => c.id === ui.activeCharId)) {
      ui.activeCharId = state.characters[0]?.id || null;
    }
    if (!state.relations.some((r) => r.id === ui.selectedRelId)) {
      ui.selectedRelId = state.relations[0]?.id || null;
    }
  }

  function activeChar() {
    return state.characters.find((c) => c.id === ui.activeCharId) || state.characters[0];
  }

  function interpretLevel(q, val) {
    if (val === undefined || val === null) return null;
    const idx = Math.min(4, Math.max(0, Math.floor((val / 100) * 4.999)));
    return q.levels[idx];
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 2000);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', ui.theme);
    const btn = document.getElementById('btn-theme');
    if (btn) btn.textContent = ui.theme === 'dark' ? '밝게' : '어둡게';
    localStorage.setItem(THEME_KEY, ui.theme);
  }

  function updateUndoButtons() {
    document.getElementById('btn-undo').disabled = undoStack.length === 0;
    document.getElementById('btn-redo').disabled = redoStack.length === 0;
  }

  function filteredQuestions(char) {
    const qText = ui.search.trim().toLowerCase();
    return window.STUDIO_QUESTIONS.filter((q) => {
      const ans = char?.answers?.[q.id];
      const answered = ans && (ans.common !== undefined && ans.common !== null);
      if (ui.category === 'core' && !q.core) return false;
      if (ui.category === 'unset' && answered) return false;
      if (ui.category === 'pinned' && !ans?.pinned) return false;
      if (ui.category === 'memoed' && !ans?.memo?.trim() && !ans?.exception?.trim()) return false;
      if (!['all', 'core', 'unset', 'pinned', 'memoed'].includes(ui.category) && q.cat !== ui.category) return false;
      if (qText) {
        const hay = `${q.title} ${q.left} ${q.right} ${ans?.memo || ''} ${ans?.exception || ''}`.toLowerCase();
        if (!hay.includes(qText)) return false;
      }
      return true;
    });
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 렌더링
  function render() {
    applyTheme();
    updateUndoButtons();
    renderSidebar();
    renderMain();
    renderInspector();
  }

  function renderSidebar() {
    const charList = document.getElementById('character-list');
    charList.innerHTML = state.characters.map((c) => {
      const count = Object.values(c.answers || {}).filter((a) => a && a.common !== undefined).length;
      return `
        <div class="char-item ${c.id === ui.activeCharId ? 'active' : ''}" data-char-id="${c.id}">
          <div class="char-item-left">
            <span class="char-swatch" style="background:${c.color}"></span>
            <span class="char-name">${escapeHtml(c.name)}</span>
          </div>
          <span class="char-count">${count}개</span>
        </div>
      `;
    }).join('');

    charList.querySelectorAll('.char-item').forEach((el) => {
      el.onclick = () => {
        ui.activeCharId = el.dataset.charId;
        closeMobileDrawers();
        render();
      };
    });

    document.querySelectorAll('.mode-btn, .m-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === ui.mode);
    });

    const catSection = document.getElementById('category-section');
    catSection.classList.toggle('hidden', ui.mode !== 'questions');

    if (ui.mode === 'questions') {
      const char = activeChar();
      const catList = document.getElementById('category-list');
      catList.innerHTML = window.STUDIO_CATEGORIES.map((cat) => {
        let count = 0;
        if (cat.id === 'all') count = window.STUDIO_QUESTIONS.length;
        else if (cat.id === 'core') count = window.STUDIO_QUESTIONS.filter((q) => q.core).length;
        else if (cat.id === 'unset') count = window.STUDIO_QUESTIONS.filter((q) => char?.answers?.[q.id]?.common === undefined).length;
        else if (cat.id === 'pinned') count = window.STUDIO_QUESTIONS.filter((q) => char?.answers?.[q.id]?.pinned).length;
        else if (cat.id === 'memoed') count = window.STUDIO_QUESTIONS.filter((q) => char?.answers?.[q.id]?.memo?.trim() || char?.answers?.[q.id]?.exception?.trim()).length;
        else count = window.STUDIO_QUESTIONS.filter((q) => q.cat === cat.id).length;

        return `
          <button class="cat-btn ${ui.category === cat.id ? 'active' : ''}" data-cat="${cat.id}">
            <span>${cat.name}</span>
            <span class="cat-count">${count}</span>
          </button>
        `;
      }).join('');

      catList.querySelectorAll('.cat-btn').forEach((btn) => {
        btn.onclick = () => {
          ui.category = btn.dataset.cat;
          closeMobileDrawers();
          render();
        };
      });
    }
  }

  function renderMain() {
    const main = document.getElementById('main-canvas');
    const ws = document.querySelector('.workspace');
    const showInspector = ui.mode === 'questions';
    ws.classList.toggle('no-inspector', !showInspector);

    if (ui.mode === 'questions') renderQuestions(main);
    else if (ui.mode === 'mindmap') renderMindmap(main);
    else if (ui.mode === 'timeline') renderTimeline(main);
    else if (ui.mode === 'relation') renderRelation(main);
    else if (ui.mode === 'balance') renderBalance(main);
    else if (ui.mode === 'story') renderStory(main);
    else if (ui.mode === 'templates' && window.renderTemplatesMode) {
      window.renderTemplatesMode(main, state, ui, { commit, escapeHtml, showToast });
    }
  }

  function renderQuestions(main) {
    const char = activeChar();
    if (!char) return;
    const list = filteredQuestions(char);
    const catName = window.STUDIO_CATEGORIES.find((c) => c.id === ui.category)?.name || '문항';
    const answeredCount = Object.values(char.answers || {}).filter((a) => a && a.common !== undefined).length;

    main.innerHTML = `
      <div class="canvas-header">
        <div class="canvas-title-wrap">
          <h1>${escapeHtml(char.name)} · ${catName}</h1>
          <div class="canvas-subtitle">${escapeHtml(char.tagline || '한줄 소개를 입력해 보세요')} · ${answeredCount} / ${window.STUDIO_QUESTIONS.length}개 설정됨</div>
        </div>
        <button class="secondary-btn mobile-only" id="btn-mobile-char-info">캐릭터 · 요약</button>
      </div>
      <div class="question-list" id="question-list">
        ${list.length === 0 ? `<div class="panel-card">조건에 맞는 문항이 없습니다.</div>` : list.map((q) => renderQuestionCard(char, q)).join('')}
      </div>
    `;

    const mobCharBtn = document.getElementById('btn-mobile-char-info');
    if (mobCharBtn) {
      mobCharBtn.onclick = () => {
        ui.inspectorTab = 'character';
        renderInspector();
        openMobileInspector();
      };
    }

    main.querySelectorAll('.q-card').forEach((card) => {
      const qid = card.dataset.qid;
      card.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.closest('input')) return;
        ui.selectedQuestionId = qid;
        ui.inspectorTab = 'question';
        render();
      });
    });

    main.querySelectorAll('.q-detail-btn').forEach((btn) => {
      btn.onclick = () => {
        ui.selectedQuestionId = btn.dataset.qid;
        ui.inspectorTab = 'question';
        render();
        openMobileInspector();
      };
    });

    main.querySelectorAll('.star-btn').forEach((btn) => {
      btn.onclick = () => {
        const qid = btn.dataset.qid;
        commit((s) => {
          const c = s.characters.find((x) => x.id === ui.activeCharId);
          c.answers[qid] = c.answers[qid] || {};
          c.answers[qid].pinned = !c.answers[qid].pinned;
        });
      };
    });

    main.querySelectorAll('.split-toggle-btn:not(.q-detail-btn)').forEach((btn) => {
      btn.onclick = () => {
        const qid = btn.dataset.qid;
        commit((s) => {
          const c = s.characters.find((x) => x.id === ui.activeCharId);
          const a = c.answers[qid] || { common: 50, outer: 50, inner: 50 };
          if (a.common === undefined) a.common = 50;
          a.split = !a.split;
          if (a.split) {
            if (a.outer === undefined) a.outer = a.common;
            if (a.inner === undefined) a.inner = a.common;
          }
          c.answers[qid] = a;
        });
      };
    });

    main.querySelectorAll('.trait-range').forEach((input) => {
      input.addEventListener('input', (e) => {
        const qid = input.dataset.qid;
        const kind = input.dataset.kind;
        const val = Number(e.target.value);
        ui.selectedQuestionId = qid;
        commit((s) => {
          const c = s.characters.find((x) => x.id === ui.activeCharId);
          const a = c.answers[qid] || {};
          a[kind] = val;
          if (kind === 'common') {
            a.outer = val;
            a.inner = val;
          } else if (a.common === undefined) {
            a.common = val;
          }
          c.answers[qid] = a;
        }, { recordUndo: false });
      });
      input.addEventListener('pointerdown', () => pushUndo());
    });
  }

  function renderQuestionCard(char, q) {
    const a = char.answers?.[q.id] || {};
    const hasVal = a.common !== undefined && a.common !== null;
    const catLabel = window.STUDIO_CATEGORIES.find((c) => c.id === q.cat)?.name || '';
    const isSel = ui.selectedQuestionId === q.id;

    let slidersHtml = '';
    if (a.split) {
      slidersHtml = `
        <div class="slider-row">
          <span class="slider-badge outer">겉</span>
          <input type="range" min="0" max="100" value="${a.outer ?? 50}" class="trait-range outer" data-qid="${q.id}" data-kind="outer" />
        </div>
        <div class="slider-row">
          <span class="slider-badge inner">속</span>
          <input type="range" min="0" max="100" value="${a.inner ?? 50}" class="trait-range inner" data-qid="${q.id}" data-kind="inner" />
        </div>
      `;
    } else {
      slidersHtml = `
        <div class="slider-row">
          <span class="slider-badge common">공통</span>
          <input type="range" min="0" max="100" value="${a.common ?? 50}" class="trait-range" data-qid="${q.id}" data-kind="common" />
        </div>
      `;
    }

    let interpHtml = '<span class="q-unset">아직 정하지 않았어요. 막대를 움직이면 설정됩니다.</span>';
    if (hasVal) {
      if (a.split) {
        interpHtml = `<span><b>겉:</b> ${escapeHtml(interpretLevel(q, a.outer ?? 50))} &nbsp;|&nbsp; <b>속:</b> ${escapeHtml(interpretLevel(q, a.inner ?? 50))}</span>`;
      } else {
        interpHtml = `<span>${escapeHtml(interpretLevel(q, a.common))}</span>`;
      }
    }

    return `
      <div class="q-card ${isSel ? 'selected' : ''}" data-qid="${q.id}">
        <div class="q-card-top">
          <div class="q-title-group">
            <span class="q-cat-badge">${catLabel}</span>
            <span class="q-title">${escapeHtml(q.title)}</span>
          </div>
          <div class="q-actions">
            <button class="split-toggle-btn mobile-only q-detail-btn" data-qid="${q.id}">메모</button>
            <button class="split-toggle-btn ${a.split ? 'active' : ''}" data-qid="${q.id}" title="내면과 외면을 따로 설정">내면·외면 구분</button>
            <button class="star-btn ${a.pinned ? 'active' : ''}" data-qid="${q.id}">★ 중심</button>
          </div>
        </div>
        <div class="slider-labels">
          <span>${escapeHtml(q.left)}</span>
          <span>${escapeHtml(q.right)}</span>
        </div>
        <div class="slider-track-wrap">${slidersHtml}</div>
        <div class="q-interpretation">${interpHtml}</div>
        ${a.memo ? `<div class="q-memo-preview">메모: ${escapeHtml(a.memo)}</div>` : ''}
      </div>
    `;
  }

  function renderMindmap(main) {
    const char = activeChar();
    if (!char) return;

    const answers = char.answers || {};
    const answeredQs = window.STUDIO_QUESTIONS.filter((q) => answers[q.id]?.common !== undefined);

    const pinned = answeredQs.filter((q) => answers[q.id]?.pinned);
    const contrasts = answeredQs.filter((q) => {
      const a = answers[q.id];
      return a.split && Math.abs((a.outer ?? 50) - (a.inner ?? 50)) >= 20;
    });
    const extremes = answeredQs.filter((q) => {
      const v = answers[q.id].common;
      return !answers[q.id].pinned && (v <= 25 || v >= 75);
    });
    const memos = answeredQs.filter((q) => answers[q.id]?.memo?.trim());
    const exceptions = answeredQs.filter((q) => answers[q.id]?.exception?.trim());
    const stages = char.stages || [];

    const fmt = (q) => {
      const a = answers[q.id];
      if (a.split) return `<b>${q.title}:</b> 겉(${interpretLevel(q, a.outer)}) / 속(${interpretLevel(q, a.inner)})`;
      return `<b>${q.title}:</b> ${interpretLevel(q, a.common)}`;
    };

    main.innerHTML = `
      <div class="canvas-header">
        <div class="canvas-title-wrap">
          <h1>마인드맵 · ${escapeHtml(char.name)}</h1>
          <div class="canvas-subtitle">설정한 문항과 메모를 자동으로 구조화해 보여줍니다.</div>
        </div>
        <div class="pill-tabs">
          <button class="pill-tab ${ui.mindmapCoreOnly ? 'active' : ''}" id="mm-core">핵심만</button>
          <button class="pill-tab ${!ui.mindmapCoreOnly ? 'active' : ''}" id="mm-all">모두 보기</button>
        </div>
      </div>

      <div class="mindmap-board" id="mindmap-board">
        <div class="mm-center" style="border-color:${char.color}">
          <div class="mm-center-name">${escapeHtml(char.name)}</div>
          <div class="mm-center-tag">${escapeHtml(char.tagline || char.role || '캐릭터 한줄 소개')}</div>
        </div>

        <div class="mm-branches">
          <div class="mm-branch">
            <div class="mm-branch-title"><span>★ 중심 성격</span><span>${pinned.length}</span></div>
            <ul>${pinned.length ? pinned.map((q) => `<li>${fmt(q)}</li>`).join('') : '<li class="q-unset">중심 설정(★)을 눌러 지정해 보세요</li>'}</ul>
          </div>

          <div class="mm-branch">
            <div class="mm-branch-title"><span>의도한 반전 (겉 vs 속)</span><span>${contrasts.length}</span></div>
            <ul>${contrasts.length ? contrasts.map((q) => `<li>${fmt(q)}</li>`).join('') : '<li class="q-unset">내면·외면 차이가 큰 문항이 없습니다</li>'}</ul>
          </div>

          ${!ui.mindmapCoreOnly ? `
          <div class="mm-branch">
            <div class="mm-branch-title"><span>눈에 띄는 성격</span><span>${extremes.length}</span></div>
            <ul>${extremes.length ? extremes.slice(0, 6).map((q) => `<li>${fmt(q)}</li>`).join('') : '<li class="q-unset">뚜렷한 성향 문항이 아직 없습니다</li>'}</ul>
          </div>` : ''}

          <div class="mm-branch">
            <div class="mm-branch-title"><span>화수별 변화</span><span>${stages.length}</span></div>
            <ul>${stages.length ? stages.map((st) => `<li><b>${escapeHtml(st.label)}</b> — ${escapeHtml(st.trigger || '계기 미정')}</li>`).join('') : '<li class="q-unset">화수별 변화가 없습니다</li>'}</ul>
          </div>

          ${!ui.mindmapCoreOnly ? `
          <div class="mm-branch">
            <div class="mm-branch-title"><span>왜 그럴까 (메모)</span><span>${memos.length}</span></div>
            <ul>${memos.length ? memos.slice(0, 6).map((q) => `<li><b>${q.title}:</b> ${escapeHtml(answers[q.id].memo)}</li>`).join('') : '<li class="q-unset">작성된 메모가 없습니다</li>'}</ul>
          </div>
          <div class="mm-branch">
            <div class="mm-branch-title"><span>예외 상황</span><span>${exceptions.length}</span></div>
            <ul>${exceptions.length ? exceptions.slice(0, 6).map((q) => `<li><b>${q.title}:</b> ${escapeHtml(answers[q.id].exception)}</li>`).join('') : '<li class="q-unset">작성된 예외가 없습니다</li>'}</ul>
          </div>` : ''}
        </div>
      </div>
    `;

    document.getElementById('mm-core').onclick = () => { ui.mindmapCoreOnly = true; render(); };
    document.getElementById('mm-all').onclick = () => { ui.mindmapCoreOnly = false; render(); };
  }

  function renderTimeline(main) {
    const char = activeChar();
    if (!char) return;
    const stages = char.stages || [];
    const trackQs = window.STUDIO_QUESTIONS.filter((q) => ['q_laugh', 'q_mind_door', 'q_hide_emo', 'q_trust_speed', 'q_rely'].includes(q.id));

    main.innerHTML = `
      <div class="canvas-header">
        <div class="canvas-title-wrap">
          <h1>화수별 변화 · ${escapeHtml(char.name)}</h1>
          <div class="canvas-subtitle">사건과 계기에 따라 캐릭터의 성격 수치가 어떻게 달라지는지 기록합니다.</div>
        </div>
        <button class="primary-btn" id="btn-add-stage">+ 변화 시점 추가</button>
      </div>
      <div class="timeline-grid">
        ${stages.map((st, idx) => `
          <div class="stage-card">
            <div class="stage-header">
              <div style="display:flex; gap:8px; flex:1; flex-wrap:wrap;">
                <input class="field-input stage-label" data-idx="${idx}" value="${escapeHtml(st.label)}" style="max-width:140px; font-weight:700;" placeholder="예: 12화부터" />
                <input class="field-input stage-trigger" data-idx="${idx}" value="${escapeHtml(st.trigger)}" style="flex:1; min-width:200px;" placeholder="변화의 계기 (예: 비밀을 들킨 뒤)" />
              </div>
              <button class="danger-btn stage-del" data-idx="${idx}">삭제</button>
            </div>
            <div class="question-list">
              ${trackQs.map((q) => {
                const val = st.changes?.[q.id] ?? char.answers?.[q.id]?.common ?? 50;
                return `
                  <div class="slider-row">
                    <span style="width:92px; font-size:12px; font-weight:600;">${q.title}</span>
                    <span style="font-size:11px; color:var(--text-muted); width:76px; text-align:right;">${q.left}</span>
                    <input type="range" min="0" max="100" value="${val}" class="trait-range stage-range" data-idx="${idx}" data-qid="${q.id}" />
                    <span style="font-size:11px; color:var(--text-muted); width:76px;">${q.right}</span>
                    <span style="font-size:12px; width:34px; text-align:right; font-weight:700;">${val}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    document.getElementById('btn-add-stage').onclick = () => {
      commit((s) => {
        const c = s.characters.find((x) => x.id === ui.activeCharId);
        c.stages = c.stages || [];
        c.stages.push({ id: 'st_' + Date.now(), label: '새 시점', trigger: '', changes: {} });
      });
    };

    main.querySelectorAll('.stage-label').forEach((inp) => {
      inp.onchange = () => {
        const idx = Number(inp.dataset.idx);
        commit((s) => { s.characters.find((x) => x.id === ui.activeCharId).stages[idx].label = inp.value; });
      };
    });
    main.querySelectorAll('.stage-trigger').forEach((inp) => {
      inp.onchange = () => {
        const idx = Number(inp.dataset.idx);
        commit((s) => { s.characters.find((x) => x.id === ui.activeCharId).stages[idx].trigger = inp.value; });
      };
    });
    main.querySelectorAll('.stage-del').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.idx);
        commit((s) => { s.characters.find((x) => x.id === ui.activeCharId).stages.splice(idx, 1); });
      };
    });
    main.querySelectorAll('.stage-range').forEach((rng) => {
      rng.oninput = () => {
        const idx = Number(rng.dataset.idx);
        const qid = rng.dataset.qid;
        commit((s) => {
          const st = s.characters.find((x) => x.id === ui.activeCharId).stages[idx];
          st.changes = st.changes || {};
          st.changes[qid] = Number(rng.value);
        }, { recordUndo: false });
      };
    });
  }

  function renderRelation(main) {
    const rel = state.relations.find((r) => r.id === ui.selectedRelId) || state.relations[0] || null;
    if (rel) ui.selectedRelId = rel.id;

    main.innerHTML = `
      <div class="canvas-header">
        <div class="canvas-title-wrap">
          <h1>관계도</h1>
          <div class="canvas-subtitle">인물 카드를 드래그해 배치하고, 관계선 라벨을 눌러 관계를 편집하세요.</div>
        </div>
        <button class="primary-btn" id="btn-add-rel">+ 관계 추가</button>
      </div>
      <div class="relation-layout">
        <div class="relation-canvas-box" id="rel-canvas">
          <svg class="relation-svg" id="rel-svg"></svg>
          ${state.characters.map((c, i) => {
            const pos = state.nodePositions[c.id] || { x: 25 + (i % 3) * 25, y: 30 + Math.floor(i / 3) * 35 };
            return `
              <div class="rel-node" data-cid="${c.id}" style="left:${pos.x}%; top:${pos.y}%; border-color:${c.color}">
                <div style="font-weight:700;">${escapeHtml(c.name)}</div>
                <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(c.role || '인물')}</div>
              </div>
            `;
          }).join('')}
          ${state.relations.map((r) => {
            const p1 = state.nodePositions[r.from] || { x: 30, y: 50 };
            const p2 = state.nodePositions[r.to] || { x: 70, y: 50 };
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            return `<button class="rel-edge-label ${r.id === ui.selectedRelId ? 'selected' : ''}" data-rid="${r.id}" style="left:${mx}%; top:${my}%">${escapeHtml(r.title || '관계')}</button>`;
          }).join('')}
        </div>

        <div class="panel-card">
          ${rel ? `
            <div class="section-header"><span>선택한 관계 편집</span><button class="danger-btn" id="btn-del-rel">삭제</button></div>
            <div class="field-group">
              <label class="field-label">인물 A</label>
              <select class="field-select" id="rel-from">${state.characters.map((c) => `<option value="${c.id}" ${c.id === rel.from ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}</select>
            </div>
            <div class="field-group">
              <label class="field-label">인물 B</label>
              <select class="field-select" id="rel-to">${state.characters.map((c) => `<option value="${c.id}" ${c.id === rel.to ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}</select>
            </div>
            <div class="field-group">
              <label class="field-label">관계 이름</label>
              <input class="field-input" id="rel-title" value="${escapeHtml(rel.title)}" />
            </div>
            <div class="field-group">
              <label class="field-label">A → B 태도</label>
              <textarea class="field-textarea" id="rel-ft">${escapeHtml(rel.fromToAttitude)}</textarea>
            </div>
            <div class="field-group">
              <label class="field-label">B → A 태도</label>
              <textarea class="field-textarea" id="rel-tf">${escapeHtml(rel.toFromAttitude)}</textarea>
            </div>
          ` : '<div class="q-unset">아직 등록된 관계가 없습니다. 상단에서 + 관계 추가를 눌러 주세요.</div>'}
        </div>
      </div>
    `;

    drawRelLines();

    // 노드 드래그 (마우스 + 모바일 터치 Pointer Events)
    const box = document.getElementById('rel-canvas');
    box.querySelectorAll('.rel-node').forEach((node) => {
      node.onpointerdown = (e) => {
        e.preventDefault();
        const cid = node.dataset.cid;
        const rect = box.getBoundingClientRect();
        pushUndo();
        const onMove = (ev) => {
          const x = Math.min(90, Math.max(10, ((ev.clientX - rect.left) / rect.width) * 100));
          const y = Math.min(90, Math.max(10, ((ev.clientY - rect.top) / rect.height) * 100));
          state.nodePositions[cid] = { x, y };
          node.style.left = x + '%';
          node.style.top = y + '%';
          drawRelLines();
          box.querySelectorAll('.rel-edge-label').forEach((lbl) => {
            const r = state.relations.find((x) => x.id === lbl.dataset.rid);
            if (!r) return;
            const p1 = state.nodePositions[r.from] || { x: 30, y: 50 };
            const p2 = state.nodePositions[r.to] || { x: 70, y: 50 };
            lbl.style.left = ((p1.x + p2.x) / 2) + '%';
            lbl.style.top = ((p1.y + p2.y) / 2) + '%';
          });
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          scheduleSave();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      };
    });

    box.querySelectorAll('.rel-edge-label').forEach((lbl) => {
      lbl.onclick = () => { ui.selectedRelId = lbl.dataset.rid; render(); };
    });

    document.getElementById('btn-add-rel').onclick = () => {
      if (state.characters.length < 2) return showToast('인물이 2명 이상 필요합니다');
      commit((s) => {
        const id = 'rel_' + Date.now();
        s.relations.push({
          id,
          from: s.characters[0].id,
          to: s.characters[1].id,
          title: '새로운 관계',
          fromToAttitude: '',
          toFromAttitude: ''
        });
        ui.selectedRelId = id;
      });
    };

    if (rel) {
      document.getElementById('btn-del-rel').onclick = () => commit((s) => {
        s.relations = s.relations.filter((r) => r.id !== rel.id);
        ui.selectedRelId = s.relations[0]?.id || null;
      });
      document.getElementById('rel-from').onchange = (e) => commit((s) => { s.relations.find((r) => r.id === rel.id).from = e.target.value; });
      document.getElementById('rel-to').onchange = (e) => commit((s) => { s.relations.find((r) => r.id === rel.id).to = e.target.value; });
      document.getElementById('rel-title').onchange = (e) => commit((s) => { s.relations.find((r) => r.id === rel.id).title = e.target.value; });
      document.getElementById('rel-ft').onchange = (e) => commit((s) => { s.relations.find((r) => r.id === rel.id).fromToAttitude = e.target.value; });
      document.getElementById('rel-tf').onchange = (e) => commit((s) => { s.relations.find((r) => r.id === rel.id).toFromAttitude = e.target.value; });
    }
  }

  function drawRelLines() {
    const svg = document.getElementById('rel-svg');
    if (!svg) return;
    svg.innerHTML = state.relations.map((r) => {
      const p1 = state.nodePositions[r.from] || { x: 30, y: 50 };
      const p2 = state.nodePositions[r.to] || { x: 70, y: 50 };
      const isSel = r.id === ui.selectedRelId;
      return `<line x1="${p1.x}%" y1="${p1.y}%" x2="${p2.x}%" y2="${p2.y}%" stroke="${isSel ? 'var(--accent)' : 'var(--border)'}" stroke-width="${isSel ? 3 : 2}" />`;
    }).join('');
  }

  function renderBalance(main) {
    const axes = window.STUDIO_QUESTIONS.filter((q) => q.core);
    main.innerHTML = `
      <div class="canvas-header">
        <div class="canvas-title-wrap">
          <h1>출연진 성격 균형 비교</h1>
          <div class="canvas-subtitle">등장인물들의 핵심 성향이 한쪽에 치우치지 않았는지 한눈에 비교합니다.</div>
        </div>
      </div>
      <div class="balance-card" id="balance-card">
        <div class="balance-legend">
          ${state.characters.map((c) => `
            <div class="legend-item">
              <span class="char-swatch" style="background:${c.color}"></span>
              <b>${escapeHtml(c.name)}</b>
            </div>
          `).join('')}
        </div>
        ${axes.map((q) => `
          <div class="balance-row">
            <div style="display:flex; justify-content:space-between; font-size:12px;">
              <span style="color:var(--text-muted)">${escapeHtml(q.left)}</span>
              <b>${escapeHtml(q.title)}</b>
              <span style="color:var(--text-muted)">${escapeHtml(q.right)}</span>
            </div>
            <div class="balance-bar">
              ${state.characters.map((c) => {
                const v = c.answers?.[q.id]?.common;
                if (v === undefined) return '';
                return `<div class="balance-marker" title="${escapeHtml(c.name)}: ${v}" style="left:${v}%; background:${c.color};"></div>`;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderStory(main) {
    const st = state.story || { era: '', setting: '', motif: '', logline: '', episodes: [] };
    main.innerHTML = `
      <div class="canvas-header">
        <div class="canvas-title-wrap">
          <h1>스토리 보드</h1>
          <div class="canvas-subtitle">세계관과 화수별 에피소드 흐름을 캐릭터 설정과 함께 정리합니다.</div>
        </div>
        <button class="primary-btn" id="btn-add-ep">+ 에피소드 추가</button>
      </div>
      <div class="story-grid">
        <div class="panel-card">
          <div class="section-header"><span>세계관 · 로그라인</span></div>
          <div class="field-group">
            <label class="field-label">시대 / 배경</label>
            <input class="field-input" id="st-era" value="${escapeHtml(st.era)}" />
          </div>
          <div class="field-group">
            <label class="field-label">주요 무대</label>
            <input class="field-input" id="st-setting" value="${escapeHtml(st.setting)}" />
          </div>
          <div class="field-group">
            <label class="field-label">핵심 모티프</label>
            <input class="field-input" id="st-motif" value="${escapeHtml(st.motif)}" />
          </div>
          <div class="field-group">
            <label class="field-label">로그라인</label>
            <textarea class="field-textarea" id="st-logline" style="min-height:110px;">${escapeHtml(st.logline)}</textarea>
          </div>
        </div>
        <div class="timeline-grid">
          ${(st.episodes || []).map((ep, idx) => `
            <div class="episode-card">
              <div style="display:flex; gap:8px; align-items:center;">
                <input class="field-input ep-num" data-idx="${idx}" value="${escapeHtml(ep.number)}" style="max-width:84px; font-weight:700;" />
                <input class="field-input ep-title" data-idx="${idx}" value="${escapeHtml(ep.title)}" style="flex:1; font-weight:700;" placeholder="에피소드 제목" />
                <button class="danger-btn ep-del" data-idx="${idx}">삭제</button>
              </div>
              <textarea class="field-textarea ep-sum" data-idx="${idx}" placeholder="줄거리 및 캐릭터 변화 포인트">${escapeHtml(ep.summary)}</textarea>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    document.getElementById('st-era').onchange = (e) => commit((s) => { s.story.era = e.target.value; });
    document.getElementById('st-setting').onchange = (e) => commit((s) => { s.story.setting = e.target.value; });
    document.getElementById('st-motif').onchange = (e) => commit((s) => { s.story.motif = e.target.value; });
    document.getElementById('st-logline').onchange = (e) => commit((s) => { s.story.logline = e.target.value; });

    document.getElementById('btn-add-ep').onclick = () => commit((s) => {
      s.story.episodes.push({ id: 'ep_' + Date.now(), number: `${s.story.episodes.length + 1}화`, title: '', summary: '' });
    });

    main.querySelectorAll('.ep-num').forEach((inp) => inp.onchange = () => commit((s) => { s.story.episodes[inp.dataset.idx].number = inp.value; }));
    main.querySelectorAll('.ep-title').forEach((inp) => inp.onchange = () => commit((s) => { s.story.episodes[inp.dataset.idx].title = inp.value; }));
    main.querySelectorAll('.ep-sum').forEach((inp) => inp.onchange = () => commit((s) => { s.story.episodes[inp.dataset.idx].summary = inp.value; }));
    main.querySelectorAll('.ep-del').forEach((btn) => btn.onclick = () => commit((s) => { s.story.episodes.splice(btn.dataset.idx, 1); }));
  }

  function renderInspector() {
    const insp = document.getElementById('inspector');
    if (ui.mode !== 'questions') return;
    const char = activeChar();
    const q = window.STUDIO_QUESTIONS.find((x) => x.id === ui.selectedQuestionId) || window.STUDIO_QUESTIONS[0];
    const a = char?.answers?.[q.id] || {};

    let bodyHtml = '';
    if (ui.inspectorTab === 'question') {
      const relatedQs = (q.related || []).map((id) => window.STUDIO_QUESTIONS.find((x) => x.id === id)).filter(Boolean);
      bodyHtml = `
        <div style="font-weight:700; font-size:15px;">${escapeHtml(q.title)}</div>
        <div class="field-group">
          <label class="field-label">예외 (이럴 때는 달라요)</label>
          <textarea class="field-textarea" id="insp-exception" placeholder="예: 단골이 만들어 온 음식은 남기지 않는다">${escapeHtml(a.exception || '')}</textarea>
        </div>
        <div class="field-group">
          <label class="field-label">이유와 메모</label>
          <textarea class="field-textarea" id="insp-memo" placeholder="왜 이런 성격을 갖게 되었는지 적어보세요">${escapeHtml(a.memo || '')}</textarea>
        </div>
        <div class="field-group">
          <label class="field-label">나온 화수</label>
          <input class="field-input" id="insp-episode" value="${escapeHtml(a.episode || '')}" placeholder="예: 1화, 12화" />
        </div>
        <div class="field-group">
          <label class="field-label">함께 정하면 좋은 문항</label>
          <div class="chip-list">
            ${relatedQs.map((rq) => `<button class="link-chip" data-rqid="${rq.id}">${escapeHtml(rq.title)}</button>`).join('')}
          </div>
        </div>
        <button class="danger-btn" id="btn-clear-q">이 문항 설정 지우기</button>
      `;
    } else if (ui.inspectorTab === 'character') {
      bodyHtml = `
        <div class="field-group">
          <label class="field-label">이름</label>
          <input class="field-input" id="ch-name" value="${escapeHtml(char.name)}" />
        </div>
        <div class="field-group">
          <label class="field-label">역할</label>
          <input class="field-input" id="ch-role" value="${escapeHtml(char.role || '')}" />
        </div>
        <div class="field-group">
          <label class="field-label">한줄 소개</label>
          <input class="field-input" id="ch-tagline" value="${escapeHtml(char.tagline || '')}" />
        </div>
        <div class="field-group">
          <label class="field-label">상세 설정</label>
          <textarea class="field-textarea" id="ch-bio" style="min-height:110px;">${escapeHtml(char.bio || '')}</textarea>
        </div>
        <div class="field-group">
          <label class="field-label">대표 색상</label>
          <input type="color" id="ch-color" value="${char.color}" style="width:48px; height:32px; border:none; background:none; cursor:pointer;" />
        </div>
        ${state.characters.length > 1 ? `<button class="danger-btn" id="btn-del-char">이 캐릭터 삭제</button>` : ''}
      `;
    } else {
      bodyHtml = `<pre class="export-preview" style="max-height:none;">${escapeHtml(buildCharacterSummary(char))}</pre>`;
    }

    insp.innerHTML = `
      <div class="inspector-tabs">
        <button class="insp-tab ${ui.inspectorTab === 'question' ? 'active' : ''}" data-tab="question">문항</button>
        <button class="insp-tab ${ui.inspectorTab === 'character' ? 'active' : ''}" data-tab="character">캐릭터</button>
        <button class="insp-tab ${ui.inspectorTab === 'summary' ? 'active' : ''}" data-tab="summary">요약</button>
      </div>
      ${bodyHtml}
    `;

    insp.querySelectorAll('.insp-tab').forEach((t) => {
      t.onclick = () => { ui.inspectorTab = t.dataset.tab; renderInspector(); };
    });

    if (ui.inspectorTab === 'question') {
      document.getElementById('insp-exception').onchange = (e) => commit((s) => {
        const c = s.characters.find((x) => x.id === ui.activeCharId);
        c.answers[q.id] = c.answers[q.id] || {};
        c.answers[q.id].exception = e.target.value;
      });
      document.getElementById('insp-memo').onchange = (e) => commit((s) => {
        const c = s.characters.find((x) => x.id === ui.activeCharId);
        c.answers[q.id] = c.answers[q.id] || {};
        c.answers[q.id].memo = e.target.value;
      });
      document.getElementById('insp-episode').onchange = (e) => commit((s) => {
        const c = s.characters.find((x) => x.id === ui.activeCharId);
        c.answers[q.id] = c.answers[q.id] || {};
        c.answers[q.id].episode = e.target.value;
      });
      insp.querySelectorAll('.link-chip').forEach((ch) => {
        ch.onclick = () => {
          ui.category = 'all';
          ui.selectedQuestionId = ch.dataset.rqid;
          render();
        };
      });
      document.getElementById('btn-clear-q').onclick = () => commit((s) => {
        delete s.characters.find((x) => x.id === ui.activeCharId).answers[q.id];
      });
    } else if (ui.inspectorTab === 'character') {
      document.getElementById('ch-name').onchange = (e) => commit((s) => { s.characters.find((x) => x.id === ui.activeCharId).name = e.target.value || '이름 없음'; });
      document.getElementById('ch-role').onchange = (e) => commit((s) => { s.characters.find((x) => x.id === ui.activeCharId).role = e.target.value; });
      document.getElementById('ch-tagline').onchange = (e) => commit((s) => { s.characters.find((x) => x.id === ui.activeCharId).tagline = e.target.value; });
      document.getElementById('ch-bio').onchange = (e) => commit((s) => { s.characters.find((x) => x.id === ui.activeCharId).bio = e.target.value; });
      document.getElementById('ch-color').onchange = (e) => commit((s) => { s.characters.find((x) => x.id === ui.activeCharId).color = e.target.value; });
      const delBtn = document.getElementById('btn-del-char');
      if (delBtn) {
        delBtn.onclick = () => commit((s) => {
          s.characters = s.characters.filter((x) => x.id !== ui.activeCharId);
          s.relations = s.relations.filter((r) => r.from !== ui.activeCharId && r.to !== ui.activeCharId);
          ui.activeCharId = s.characters[0]?.id || null;
        });
      }
    }
  }

  function buildCharacterSummary(char) {
    if (!char) return '';
    const lines = [
      `# ${char.name} (${char.role || '인물'})`,
      char.tagline ? `> ${char.tagline}` : '',
      char.bio ? `\n${char.bio}` : '',
      '\n## 성격 설정'
    ].filter(Boolean);

    window.STUDIO_QUESTIONS.forEach((q) => {
      const a = char.answers?.[q.id];
      if (!a || a.common === undefined) return;
      const star = a.pinned ? '★ ' : '';
      const valText = a.split
        ? `겉: ${interpretLevel(q, a.outer)} / 속: ${interpretLevel(q, a.inner)}`
        : interpretLevel(q, a.common);
      lines.push(`- ${star}${q.title}: ${valText}`);
      if (a.memo) lines.push(`  - 메모: ${a.memo}`);
      if (a.exception) lines.push(`  - 예외: ${a.exception}`);
    });
    return lines.join('\n');
  }

  function buildMarkdownProject() {
    const parts = [`# ${state.title || '캐릭터 · 스토리 프로젝트'}\n`];
    if (state.story) {
      parts.push(`## 세계관\n- 시대: ${state.story.era}\n- 무대: ${state.story.setting}\n- 모티프: ${state.story.motif}\n- 로그라인: ${state.story.logline}\n`);
    }
    state.characters.forEach((c) => parts.push(buildCharacterSummary(c) + '\n'));
    if (state.story?.episodes?.length) {
      parts.push('## 에피소드');
      state.story.episodes.forEach((ep) => parts.push(`- **${ep.number} ${ep.title}**: ${ep.summary}`));
    }
    return parts.join('\n');
  }

  function exportSummaryPng() {
    const char = activeChar();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');
    const dark = ui.theme === 'dark';

    ctx.fillStyle = dark ? '#16171a' : '#f6f5f2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = dark ? '#1f2126' : '#ffffff';
    ctx.strokeStyle = char.color;
    ctx.lineWidth = 4;
    ctx.fillRect(48, 48, 984, 1184);
    ctx.strokeRect(48, 48, 984, 1184);

    ctx.fillStyle = dark ? '#f1efe9' : '#1f1e1b';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(char.name, 90, 120);

    ctx.fillStyle = dark ? '#aba69c' : '#6c685f';
    ctx.font = '24px sans-serif';
    ctx.fillText(char.tagline || char.role || '', 90, 165);

    let y = 230;
    ctx.font = '22px sans-serif';
    const items = window.STUDIO_QUESTIONS.filter((q) => char.answers?.[q.id]?.common !== undefined).slice(0, 15);
    items.forEach((q) => {
      const a = char.answers[q.id];
      const txt = a.split
        ? `${a.pinned ? '★ ' : ''}${q.title}: [겉] ${interpretLevel(q, a.outer)} / [속] ${interpretLevel(q, a.inner)}`
        : `${a.pinned ? '★ ' : ''}${q.title}: ${interpretLevel(q, a.common)}`;
      ctx.fillStyle = dark ? '#f1efe9' : '#1f1e1b';
      ctx.fillText(txt.slice(0, 56), 90, y);
      y += 44;
      if (a.memo) {
        ctx.fillStyle = dark ? '#aba69c' : '#6c685f';
        ctx.font = '18px sans-serif';
        ctx.fillText(`  ↳ ${a.memo.slice(0, 58)}`, 90, y - 12);
        ctx.font = '22px sans-serif';
        y += 28;
      }
    });

    const link = document.createElement('a');
    link.download = `${char.name}_성격카드.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('PNG 이미지로 저장했습니다');
  }

  function downloadText(filename, content, type = 'application/json') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // 전역 이벤트 바인딩
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.onclick = () => { ui.mode = btn.dataset.mode; render(); };
  });

  document.getElementById('btn-add-char').onclick = () => {
    commit((s) => {
      const idx = s.characters.length + 1;
      const id = 'char_' + Date.now();
      s.characters.push({
        id,
        name: `캐릭터 ${idx}`,
        color: PALETTE[(idx - 1) % PALETTE.length],
        tagline: '',
        role: '인물',
        bio: '',
        answers: {},
        stages: [{ id: 'st_' + Date.now(), label: '처음', trigger: '', changes: {} }]
      });
      s.nodePositions[id] = { x: 25 + ((idx * 17) % 55), y: 25 + ((idx * 23) % 55) };
      ui.activeCharId = id;
    });
  };

  document.getElementById('global-search').oninput = (e) => {
    ui.search = e.target.value;
    if (ui.mode !== 'questions') ui.mode = 'questions';
    render();
  };

  document.getElementById('btn-theme').onclick = () => {
    ui.theme = ui.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  };

  document.getElementById('btn-undo').onclick = undo;
  document.getElementById('btn-redo').onclick = redo;

  document.getElementById('btn-new').onclick = () => {
    if (!confirm('현재 내용을 비우고 새 빈 프로젝트를 시작할까요?')) return;
    commit(() => {
      state = {
        title: '새 프로젝트',
        characters: [{ id: 'char_1', name: '주인공', color: PALETTE[0], tagline: '', role: '주인공', bio: '', answers: {}, stages: [] }],
        relations: [],
        nodePositions: { char_1: { x: 50, y: 50 } },
        story: { era: '', setting: '', motif: '', logline: '', episodes: [] }
      };
      ui.activeCharId = 'char_1';
      ui.selectedRelId = null;
    });
  };

  document.getElementById('btn-demo').onclick = () => {
    commit(() => {
      state = clone(window.DEFAULT_PROJECT);
      ui.activeCharId = state.characters[0].id;
      ui.selectedRelId = state.relations[0].id;
    });
    showToast('예시 데이터를 불러왔습니다');
  };

  document.getElementById('btn-save-json').onclick = () => {
    downloadText('character-story-project.json', JSON.stringify(state, null, 2));
    showToast('JSON 파일로 저장했습니다');
  };

  document.getElementById('btn-load-json').onclick = () => document.getElementById('file-json-input').click();
  document.getElementById('file-json-input').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.characters) throw new Error('Invalid');
        commit(() => { state = parsed; ensureValidSelections(); });
        showToast('프로젝트를 불러왔습니다');
      } catch (_) {
        showToast('올바른 JSON 파일이 아닙니다');
      }
    };
    reader.readAsText(file);
  };

  // 내보내기 모달
  const exportModal = document.getElementById('export-modal');
  document.getElementById('btn-export').onclick = () => {
    document.getElementById('export-preview').textContent = buildCharacterSummary(activeChar());
    exportModal.classList.remove('hidden');
  };
  document.getElementById('btn-close-export').onclick = () => exportModal.classList.add('hidden');
  exportModal.onclick = (e) => { if (e.target === exportModal) exportModal.classList.add('hidden'); };

  document.getElementById('btn-export-png').onclick = exportSummaryPng;
  document.getElementById('btn-copy-summary').onclick = async () => {
    try {
      await navigator.clipboard.writeText(buildCharacterSummary(activeChar()));
      showToast('요약 텍스트를 복사했습니다');
    } catch (_) {
      showToast('클립보드 복사에 실패했습니다');
    }
  };
  document.getElementById('btn-export-md').onclick = () => {
    downloadText('character-story-summary.md', buildMarkdownProject(), 'text/markdown');
    showToast('Markdown 파일로 저장했습니다');
  };

  function closeMobileDrawers() {
    document.querySelector('.sidebar')?.classList.remove('mobile-open');
    document.getElementById('inspector')?.classList.remove('mobile-open');
    document.getElementById('mobile-backdrop')?.classList.add('hidden');
  }

  function openMobileSidebar() {
    closeMobileDrawers();
    document.querySelector('.sidebar')?.classList.add('mobile-open');
    document.getElementById('mobile-backdrop')?.classList.remove('hidden');
  }

  function openMobileInspector() {
    closeMobileDrawers();
    document.getElementById('inspector')?.classList.add('mobile-open');
    document.getElementById('mobile-backdrop')?.classList.remove('hidden');
  }

  document.getElementById('btn-mobile-menu').onclick = () => {
    const sb = document.querySelector('.sidebar');
    if (sb.classList.contains('mobile-open')) closeMobileDrawers();
    else openMobileSidebar();
  };
  document.getElementById('mobile-backdrop').onclick = closeMobileDrawers;

  document.querySelectorAll('.m-tab').forEach((btn) => {
    btn.onclick = () => {
      ui.mode = btn.dataset.mode;
      closeMobileDrawers();
      render();
    };
  });

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    }
  });

  render();
})();
