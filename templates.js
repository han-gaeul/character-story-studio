(() => {
  window.TEMPLATE_TYPES = [
    { id: 'pair-sheet', name: '페어 시트' },
    { id: 'profile', name: '1인용 소개 틀' },
    { id: 'au', name: 'AU 틀' },
    { id: 'sns', name: 'SNS 틀' },
    { id: 'tendency', name: '성향표' }
  ];

  function topTraitsText(char, limit = 4) {
    if (!char) return '';
    const qs = window.STUDIO_QUESTIONS || [];
    const items = qs.filter((q) => char.answers?.[q.id]?.common !== undefined);
    items.sort((a, b) => (char.answers[b.id].pinned ? 1 : 0) - (char.answers[a.id].pinned ? 1 : 0));
    return items.slice(0, limit).map((q) => {
      const a = char.answers[q.id];
      const idx = Math.min(4, Math.max(0, Math.floor(((a.common ?? 50) / 100) * 4.999)));
      return `${q.title}: ${q.levels[idx]}`;
    }).join(' · ');
  }

  window.syncTemplateFromState = function (state, activeCharId) {
    const c1 = state.characters[0] || { name: '캐릭터 A', tagline: '', bio: '', role: '주인공' };
    const c2 = state.characters[1] || { name: '캐릭터 B', tagline: '', bio: '', role: '주요 인물' };
    const ac = state.characters.find((c) => c.id === activeCharId) || c1;
    const rel = state.relations?.[0];
    const st = state.story || {};
    const eps = (st.episodes || []).slice(0, 4);

    return {
      activeType: state.templates?.activeType || 'pair-sheet',
      theme: state.templates?.theme || 'light',
      accent: state.templates?.accent || ac.color || '#3d6b5e',
      pairSheet: {
        title: state.title || 'PAIR SHEET',
        subtitle: rel?.title || '같은 가게에서 일하는 사이',
        charAName: c1.name,
        charARole: c1.role || '주인공',
        charATag: c1.tagline || topTraitsText(c1, 2),
        charAImg: state.templates?.pairSheet?.charAImg || '',
        charBName: c2.name,
        charBRole: c2.role || '주요 인물',
        charBTag: c2.tagline || topTraitsText(c2, 2),
        charBImg: state.templates?.pairSheet?.charBImg || '',
        worldEra: st.era || '',
        worldSetting: st.setting || '',
        worldMotif: st.motif || '',
        timeline: eps.length ? eps.map((e) => `${e.number} ${e.title}: ${e.summary}`) : ['01. 첫 만남', '02. 전환점']
      },
      profile: {
        name: ac.name,
        role: ac.role || '인물',
        tagline: ac.tagline || '',
        bio: ac.bio || '',
        traits: topTraitsText(ac, 4),
        quote: ac.answers ? (Object.values(ac.answers).find((a) => a?.memo)?.memo || '한마디 대사를 적어보세요.') : '',
        img: state.templates?.profile?.img || '',
        episodes: (ac.stages || []).map((s) => `${s.label} — ${s.trigger || ''}`)
      },
      au: {
        mainTheme: st.logline || '서로의 시간을 고쳐 주는 이야기',
        cards: [
          { title: '원작 / 본편', desc: st.setting || '수리점에서 시작되는 일상' },
          { title: '캠퍼스 AU', desc: '같은 동아리 선후배로 만난 두 사람' },
          { title: '판타지 AU', desc: '고장 난 마도구를 고치는 수리공과 여행자' }
        ]
      },
      sns: {
        handle: `@${(ac.name || 'character').replace(/\s+/g, '_').toLowerCase()}`,
        location: st.setting || '어느 골목 수리점',
        caption: ac.tagline || '오늘도 조용히 문을 열었다.',
        likes: '1,234',
        time: '2시간 전',
        img: state.templates?.sns?.img || ''
      },
      tendency: {
        handle: '@my_studio',
        platform: 'X / 포스타입',
        style: '1차 창작 · 관계성 · 서사 위주',
        ng: '무단 도용 · 과도한 스포일러',
        cards: [
          { name: c1.name, desc: c1.tagline || c1.role || '' },
          { name: c2.name, desc: c2.tagline || c2.role || '' },
          { name: rel?.title || '페어', desc: st.motif || '핵심 키워드' }
        ]
      }
    };
  };

  function readImgFile(file, cb) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(reader.result);
    reader.readAsDataURL(file);
  }

  window.renderTemplatesMode = function (main, state, ui, { commit, escapeHtml, showToast }) {
    if (!state.templates) {
      state.templates = window.syncTemplateFromState(state, ui.activeCharId);
    }
    const tpl = state.templates;
    const activeType = tpl.activeType || 'pair-sheet';
    const isDark = tpl.theme === 'dark';

    main.innerHTML = `
      <div class="canvas-header">
        <div class="canvas-title-wrap">
          <h1>페어틀 스튜디오</h1>
          <div class="canvas-subtitle">성격성격에서 짠 캐릭터·스토리를 예쁜 페어틀 카드로 바로 꾸며 저장하세요.</div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="secondary-btn" id="btn-tpl-sync">현재 설정 불러오기</button>
          <button class="secondary-btn" id="btn-tpl-theme">${isDark ? '라이트 틀' : '다크 틀'}</button>
          <button class="primary-btn" id="btn-tpl-png">PNG 이미지 저장</button>
        </div>
      </div>

      <div class="pill-tabs" style="margin-bottom:14px; flex-wrap:wrap;">
        ${window.TEMPLATE_TYPES.map((t) => `<button class="pill-tab ${activeType === t.id ? 'active' : ''}" data-tpl="${t.id}">${t.name}</button>`).join('')}
      </div>

      <div class="tpl-workspace">
        <div class="tpl-preview-wrap">
          <div class="tpl-card ${isDark ? 'tpl-dark' : ''}" id="tpl-preview-card" style="--tpl-accent:${tpl.accent}">
            ${renderPreviewHtml(tpl, activeType, escapeHtml)}
          </div>
        </div>
        <div class="panel-card tpl-editor">
          ${renderEditorHtml(tpl, activeType, escapeHtml)}
        </div>
      </div>
    `;

    main.querySelectorAll('[data-tpl]').forEach((btn) => {
      btn.onclick = () => commit((s) => { s.templates.activeType = btn.dataset.tpl; });
    });

    document.getElementById('btn-tpl-theme').onclick = () => {
      commit((s) => { s.templates.theme = s.templates.theme === 'dark' ? 'light' : 'dark'; });
    };

    document.getElementById('btn-tpl-sync').onclick = () => {
      commit((s) => {
        const keepType = s.templates.activeType;
        const keepTheme = s.templates.theme;
        s.templates = window.syncTemplateFromState(s, ui.activeCharId);
        s.templates.activeType = keepType;
        s.templates.theme = keepTheme;
      });
      showToast('현재 캐릭터·스토리 설정을 반영했습니다');
    };

    document.getElementById('btn-tpl-png').onclick = () => exportTemplatePng(tpl, activeType, showToast);

    bindEditorEvents(main, activeType, commit);
  };

  function renderPreviewHtml(tpl, type, esc) {
    if (type === 'pair-sheet') {
      const d = tpl.pairSheet;
      return `
        <div class="tpl-head">
          <div>
            <div class="tpl-kicker">NOUVELLE VAGUE · PAIR SHEET</div>
            <h2 class="tpl-title">${esc(d.title)}</h2>
          </div>
          <span class="tpl-badge">${esc(d.subtitle)}</span>
        </div>
        <div class="tpl-two-col">
          <div class="tpl-char-box">
            ${d.charAImg ? `<img src="${d.charAImg}" class="tpl-avatar" />` : `<div class="tpl-avatar-ph">A</div>`}
            <div class="tpl-char-name">${esc(d.charAName)}</div>
            <div class="tpl-char-role">${esc(d.charARole)}</div>
            <p class="tpl-char-desc">${esc(d.charATag)}</p>
          </div>
          <div class="tpl-char-box">
            ${d.charBImg ? `<img src="${d.charBImg}" class="tpl-avatar" />` : `<div class="tpl-avatar-ph">B</div>`}
            <div class="tpl-char-name">${esc(d.charBName)}</div>
            <div class="tpl-char-role">${esc(d.charBRole)}</div>
            <p class="tpl-char-desc">${esc(d.charBTag)}</p>
          </div>
        </div>
        <div class="tpl-world-box">
          <div class="tpl-sec-label">WORLD</div>
          <div><b>시대:</b> ${esc(d.worldEra)} &nbsp;|&nbsp; <b>무대:</b> ${esc(d.worldSetting)}</div>
          <div><b>모티프:</b> ${esc(d.worldMotif)}</div>
        </div>
        <div class="tpl-world-box">
          <div class="tpl-sec-label">TIMELINE</div>
          <ul class="tpl-list">${d.timeline.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>
      `;
    }
    if (type === 'profile') {
      const d = tpl.profile;
      return `
        <div class="tpl-head">
          <div>
            <div class="tpl-kicker">CHARACTER PROFILE</div>
            <h2 class="tpl-title">${esc(d.name)}</h2>
          </div>
          <span class="tpl-badge">${esc(d.role)}</span>
        </div>
        <div class="tpl-profile-top">
          ${d.img ? `<img src="${d.img}" class="tpl-portrait" />` : `<div class="tpl-portrait-ph">이미지</div>`}
          <div style="flex:1; min-width:0;">
            <div class="tpl-quote">"${esc(d.quote)}"</div>
            <p class="tpl-char-desc" style="margin-top:8px;"><b>한줄 소개:</b> ${esc(d.tagline)}</p>
            <p class="tpl-char-desc">${esc(d.bio)}</p>
          </div>
        </div>
        <div class="tpl-world-box">
          <div class="tpl-sec-label">TRAITS</div>
          <div class="tpl-char-desc">${esc(d.traits || '문항을 설정하면 자동으로 채워집니다')}</div>
        </div>
        <div class="tpl-world-box">
          <div class="tpl-sec-label">EPISODES</div>
          <ul class="tpl-list">${(d.episodes.length ? d.episodes : ['화수별 변화 시점을 추가해 보세요']).map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
        </div>
      `;
    }
    if (type === 'au') {
      const d = tpl.au;
      return `
        <div class="tpl-head">
          <div>
            <div class="tpl-kicker">ALTERNATE UNIVERSE</div>
            <h2 class="tpl-title">AU 컬렉션</h2>
          </div>
        </div>
        <div class="tpl-world-box">
          <div class="tpl-sec-label">MAIN THEME</div>
          <div>${esc(d.mainTheme)}</div>
        </div>
        <div class="tpl-au-grid">
          ${d.cards.map((c, i) => `
            <div class="tpl-char-box">
              <div class="tpl-sec-label">AU 0${i + 1}</div>
              <div class="tpl-char-name">${esc(c.title)}</div>
              <p class="tpl-char-desc">${esc(c.desc)}</p>
            </div>
          `).join('')}
        </div>
      `;
    }
    if (type === 'sns') {
      const d = tpl.sns;
      return `
        <div class="tpl-sns-card">
          <div class="tpl-sns-top">
            <div class="tpl-avatar-ph" style="width:36px; height:36px; font-size:14px;">@</div>
            <div>
              <div style="font-weight:700; font-size:13px;">${esc(d.handle)}</div>
              <div style="font-size:11px; opacity:0.7;">${esc(d.location)}</div>
            </div>
          </div>
          ${d.img ? `<img src="${d.img}" class="tpl-sns-img" />` : `<div class="tpl-sns-img-ph">사진을 업로드해 보세요</div>`}
          <div class="tpl-sns-body">
            <div style="font-weight:700; font-size:13px; margin-bottom:4px;">♥ 좋아요 ${esc(d.likes)}개</div>
            <div style="font-size:13px;"><b>${esc(d.handle)}</b> ${esc(d.caption)}</div>
            <div style="font-size:11px; opacity:0.6; margin-top:6px;">${esc(d.time)}</div>
          </div>
        </div>
      `;
    }
    const d = tpl.tendency;
    return `
      <div class="tpl-head">
        <div>
          <div class="tpl-kicker">TENDENCY SHEET</div>
          <h2 class="tpl-title">${esc(d.handle)}</h2>
        </div>
        <span class="tpl-badge">${esc(d.platform)}</span>
      </div>
      <div class="tpl-world-box">
        <div><b>성향:</b> ${esc(d.style)}</div>
        <div><b>지뢰/NG:</b> ${esc(d.ng)}</div>
      </div>
      <div class="tpl-au-grid">
        ${d.cards.map((c) => `
          <div class="tpl-char-box">
            <div class="tpl-char-name">${esc(c.name)}</div>
            <p class="tpl-char-desc">${esc(c.desc)}</p>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderEditorHtml(tpl, type, esc) {
    const colorRow = `
      <div class="field-group">
        <label class="field-label">포인트 색상</label>
        <input type="color" id="tpl-accent" value="${tpl.accent}" style="width:48px; height:32px; border:none; background:none; cursor:pointer;" />
      </div>
    `;
    if (type === 'pair-sheet') {
      const d = tpl.pairSheet;
      return `
        <div class="section-header"><span>페어 시트 편집</span></div>
        ${colorRow}
        <div class="field-group"><label class="field-label">제목</label><input class="field-input" data-path="pairSheet.title" value="${esc(d.title)}" /></div>
        <div class="field-group"><label class="field-label">페어 관계 배지</label><input class="field-input" data-path="pairSheet.subtitle" value="${esc(d.subtitle)}" /></div>
        <div class="field-group"><label class="field-label">인물 A 이름 / 이미지</label>
          <input class="field-input" data-path="pairSheet.charAName" value="${esc(d.charAName)}" />
          <input type="file" accept="image/*" class="tpl-img-input" data-img-path="pairSheet.charAImg" />
        </div>
        <div class="field-group"><label class="field-label">인물 A 설명</label><textarea class="field-textarea" data-path="pairSheet.charATag">${esc(d.charATag)}</textarea></div>
        <div class="field-group"><label class="field-label">인물 B 이름 / 이미지</label>
          <input class="field-input" data-path="pairSheet.charBName" value="${esc(d.charBName)}" />
          <input type="file" accept="image/*" class="tpl-img-input" data-img-path="pairSheet.charBImg" />
        </div>
        <div class="field-group"><label class="field-label">인물 B 설명</label><textarea class="field-textarea" data-path="pairSheet.charBTag">${esc(d.charBTag)}</textarea></div>
        <div class="field-group"><label class="field-label">세계관 무대</label><input class="field-input" data-path="pairSheet.worldSetting" value="${esc(d.worldSetting)}" /></div>
      `;
    }
    if (type === 'profile') {
      const d = tpl.profile;
      return `
        <div class="section-header"><span>1인용 소개 틀 편집</span></div>
        ${colorRow}
        <div class="field-group"><label class="field-label">이름</label><input class="field-input" data-path="profile.name" value="${esc(d.name)}" /></div>
        <div class="field-group"><label class="field-label">한마디 대사</label><input class="field-input" data-path="profile.quote" value="${esc(d.quote)}" /></div>
        <div class="field-group"><label class="field-label">한줄 소개</label><input class="field-input" data-path="profile.tagline" value="${esc(d.tagline)}" /></div>
        <div class="field-group"><label class="field-label">상세 소개</label><textarea class="field-textarea" data-path="profile.bio">${esc(d.bio)}</textarea></div>
        <div class="field-group"><label class="field-label">초상화 이미지</label><input type="file" accept="image/*" class="tpl-img-input" data-img-path="profile.img" /></div>
      `;
    }
    if (type === 'au') {
      const d = tpl.au;
      return `
        <div class="section-header"><span>AU 틀 편집</span></div>
        ${colorRow}
        <div class="field-group"><label class="field-label">메인 테마</label><textarea class="field-textarea" data-path="au.mainTheme">${esc(d.mainTheme)}</textarea></div>
        ${d.cards.map((c, i) => `
          <div class="field-group">
            <label class="field-label">AU 0${i + 1} 제목 / 내용</label>
            <input class="field-input au-card-title" data-idx="${i}" value="${esc(c.title)}" />
            <textarea class="field-textarea au-card-desc" data-idx="${i}">${esc(c.desc)}</textarea>
          </div>
        `).join('')}
      `;
    }
    if (type === 'sns') {
      const d = tpl.sns;
      return `
        <div class="section-header"><span>SNS 틀 편집</span></div>
        <div class="field-group"><label class="field-label">아이디</label><input class="field-input" data-path="sns.handle" value="${esc(d.handle)}" /></div>
        <div class="field-group"><label class="field-label">위치</label><input class="field-input" data-path="sns.location" value="${esc(d.location)}" /></div>
        <div class="field-group"><label class="field-label">게시물 이미지</label><input type="file" accept="image/*" class="tpl-img-input" data-img-path="sns.img" /></div>
        <div class="field-group"><label class="field-label">본문 글</label><textarea class="field-textarea" data-path="sns.caption">${esc(d.caption)}</textarea></div>
        <div class="field-group"><label class="field-label">좋아요 수 / 시간</label>
          <input class="field-input" data-path="sns.likes" value="${esc(d.likes)}" />
          <input class="field-input" data-path="sns.time" value="${esc(d.time)}" />
        </div>
      `;
    }
    const d = tpl.tendency;
    return `
      <div class="section-header"><span>성향표 편집</span></div>
      ${colorRow}
      <div class="field-group"><label class="field-label">계정 / 이름</label><input class="field-input" data-path="tendency.handle" value="${esc(d.handle)}" /></div>
      <div class="field-group"><label class="field-label">주 플랫폼</label><input class="field-input" data-path="tendency.platform" value="${esc(d.platform)}" /></div>
      <div class="field-group"><label class="field-label">성향</label><input class="field-input" data-path="tendency.style" value="${esc(d.style)}" /></div>
      <div class="field-group"><label class="field-label">지뢰 / NG</label><input class="field-input" data-path="tendency.ng" value="${esc(d.ng)}" /></div>
    `;
  }

  function setByPath(obj, path, val) {
    const parts = path.split('.');
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
    cur[parts[parts.length - 1]] = val;
  }

  function bindEditorEvents(main, type, commit) {
    const acc = document.getElementById('tpl-accent');
    if (acc) acc.onchange = (e) => commit((s) => { s.templates.accent = e.target.value; });

    main.querySelectorAll('[data-path]').forEach((el) => {
      el.onchange = (e) => commit((s) => setByPath(s.templates, el.dataset.path, e.target.value));
    });

    main.querySelectorAll('.tpl-img-input').forEach((inp) => {
      inp.onchange = (e) => {
        const file = e.target.files[0];
        readImgFile(file, (dataUrl) => commit((s) => setByPath(s.templates, inp.dataset.imgPath, dataUrl)));
      };
    });

    if (type === 'au') {
      main.querySelectorAll('.au-card-title').forEach((el) => {
        el.onchange = (e) => commit((s) => { s.templates.au.cards[el.dataset.idx].title = e.target.value; });
      });
      main.querySelectorAll('.au-card-desc').forEach((el) => {
        el.onchange = (e) => commit((s) => { s.templates.au.cards[el.dataset.idx].desc = e.target.value; });
      });
    }
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const chars = String(text || '').split('');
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

  function exportTemplatePng(tpl, type, showToast) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    const dark = tpl.theme === 'dark';

    ctx.fillStyle = dark ? '#181a1f' : '#f6f5f2';
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.fillStyle = dark ? '#22252b' : '#ffffff';
    ctx.strokeStyle = tpl.accent || '#3d6b5e';
    ctx.lineWidth = 4;
    ctx.fillRect(48, 48, 984, 984);
    ctx.strokeRect(48, 48, 984, 984);

    ctx.fillStyle = tpl.accent || '#3d6b5e';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`NOUVELLE VAGUE × 성격성격 · ${type.toUpperCase()}`, 88, 106);

    ctx.fillStyle = dark ? '#f1efe9' : '#1f1e1b';
    let y = 160;

    if (type === 'pair-sheet') {
      const d = tpl.pairSheet;
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(d.title, 88, y);
      y += 46;
      ctx.fillStyle = dark ? '#aba69c' : '#6c685f';
      ctx.font = '24px sans-serif';
      ctx.fillText(d.subtitle, 88, y);
      y += 60;

      ctx.fillStyle = dark ? '#f1efe9' : '#1f1e1b';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(`${d.charAName} (${d.charARole})`, 88, y);
      ctx.font = '22px sans-serif';
      y = wrapCanvasText(ctx, d.charATag, 88, y + 36, 900, 32) + 24;

      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(`${d.charBName} (${d.charBRole})`, 88, y);
      ctx.font = '22px sans-serif';
      y = wrapCanvasText(ctx, d.charBTag, 88, y + 36, 900, 32) + 32;

      ctx.fillStyle = tpl.accent;
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('WORLD & TIMELINE', 88, y);
      y += 36;
      ctx.fillStyle = dark ? '#f1efe9' : '#1f1e1b';
      ctx.font = '20px sans-serif';
      y = wrapCanvasText(ctx, `${d.worldEra} | ${d.worldSetting} | ${d.worldMotif}`, 88, y, 900, 30) + 12;
      d.timeline.slice(0, 4).forEach((t) => {
        y = wrapCanvasText(ctx, `• ${t}`, 88, y, 900, 30);
      });
    } else if (type === 'profile') {
      const d = tpl.profile;
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText(`${d.name} (${d.role})`, 88, y);
      y += 52;
      ctx.fillStyle = tpl.accent;
      ctx.font = 'italic 26px sans-serif';
      y = wrapCanvasText(ctx, `"${d.quote}"`, 88, y, 900, 36) + 20;
      ctx.fillStyle = dark ? '#f1efe9' : '#1f1e1b';
      ctx.font = '22px sans-serif';
      y = wrapCanvasText(ctx, d.tagline, 88, y, 900, 32) + 16;
      y = wrapCanvasText(ctx, d.bio, 88, y, 900, 32) + 24;
      y = wrapCanvasText(ctx, `성향: ${d.traits}`, 88, y, 900, 32);
    } else if (type === 'au') {
      const d = tpl.au;
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('AU 컬렉션', 88, y);
      y += 50;
      ctx.font = '24px sans-serif';
      y = wrapCanvasText(ctx, d.mainTheme, 88, y, 900, 34) + 30;
      d.cards.forEach((c, i) => {
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText(`AU 0${i + 1} · ${c.title}`, 88, y);
        ctx.font = '22px sans-serif';
        y = wrapCanvasText(ctx, c.desc, 88, y + 34, 900, 32) + 24;
      });
    } else if (type === 'sns') {
      const d = tpl.sns;
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(d.handle, 88, y);
      ctx.font = '22px sans-serif';
      ctx.fillStyle = dark ? '#aba69c' : '#6c685f';
      ctx.fillText(d.location, 88, y + 36);
      y += 100;
      ctx.fillStyle = dark ? '#f1efe9' : '#1f1e1b';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(`♥ 좋아요 ${d.likes}개`, 88, y);
      ctx.font = '24px sans-serif';
      wrapCanvasText(ctx, d.caption, 88, y + 48, 900, 36);
    } else {
      const d = tpl.tendency;
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText(`${d.handle} · ${d.platform}`, 88, y);
      y += 60;
      ctx.font = '24px sans-serif';
      y = wrapCanvasText(ctx, `성향: ${d.style}`, 88, y, 900, 34) + 12;
      y = wrapCanvasText(ctx, `지뢰/NG: ${d.ng}`, 88, y, 900, 34) + 32;
      d.cards.forEach((c) => {
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText(c.name, 88, y);
        ctx.font = '22px sans-serif';
        y = wrapCanvasText(ctx, c.desc, 88, y + 34, 900, 32) + 20;
      });
    }

    const link = document.createElement('a');
    link.download = `페어틀_${type}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('페어틀 PNG 이미지를 저장했습니다');
  }
})();
