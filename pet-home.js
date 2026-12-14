/* Home is opened from the original pet. No permanent extra toolbar or currency. */
(() => {
  'use strict';
  const M = window.CloudletHomeModel, KEY = 'app_pet_home';
  let dialog, state, issue = '', writeFailed = false, actorTimer, wanderTimer, bodyOverflow;
  const writeError = '家園進度未能儲存。請確認瀏覽器有可用空間，再試一次。';
  const on = () => { try { return localStorage.getItem('app_pet_enabled') !== '0'; } catch { return false; } };
  function load() {
    issue = writeFailed ? writeError : '';
    try { state = M.read(localStorage.getItem(KEY)); return true; }
    catch { issue = '家園存檔暫時無法讀取，請重新整理後再試。'; state = null; return false; }
  }
  function commit(next) {
    try { localStorage.setItem(KEY, JSON.stringify(next)); state = next; issue = ''; writeFailed = false; return true; }
    catch { issue = writeError; writeFailed = true; return false; }
  }
  const flowers = (x,y,c,s=1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v18q-12-1-10-9q6-1 10 6q4-9 11-8q0 9-11 11" fill="#438962" stroke="#438962"/><path d="M-4-4a4 4 0 1 1 8 0a4 4 0 1 1 2 7a4 4 0 1 1-6 4a4 4 0 1 1-6-4a4 4 0 1 1 2-7" fill="${c}"/><circle r="3.5" fill="#ffbf40"/></g>`;
  const art = {
    house: `<ellipse cx="57" cy="88" rx="52" ry="8" fill="#48875e55"/>
    <path d="M76 36V13h11v29" fill="#b36750"/><rect x="73" y="10" width="17" height="6" rx="2" fill="#834e43"/>
    <path d="M16 47L56 13L97 47V86Q55 92 16 86Z" fill="#ffe8ae" stroke="#af6a48" stroke-width="2"/>
    <path d="M17 58L55 25L96 58V44L55 13L17 44" fill="#edb478"/>
    <path d="M6 49Q25 34 45 11Q56 0 67 11Q85 32 106 49Q105 59 93 54L56 21L19 54Q8 60 6 49" fill="#e16e4c" stroke="#a64e3d" stroke-width="3"/>
    <path d="M14 46L50 12Q57 6 64 13L78 27" fill="none" stroke="#ffa56c" stroke-width="4" stroke-linecap="round"/>
    <circle cx="56" cy="39" r="7" fill="#fff7b3" stroke="#b77649" stroke-width="3"/>
    <path d="M43 88V67a13 13 0 0 1 26 0v21" fill="#488e86" stroke="#89523d" stroke-width="3"/><circle cx="62" cy="74" r="2" fill="#ffd773"/>
    ${[23,76].map(x=>`<rect x="${x}" y="58" width="14" height="16" rx="3" fill="#fff8a9" stroke="#ae6941" stroke-width="2"/><path d="M${x} 66h14m-7-8v16" stroke="#c8864f" stroke-width="2"/>`).join('')}
    ${flowers(16,76,'#fff',.8)}${flowers(95,75,'#fa8779',.85)}`,
    garden: `<ellipse cx="57" cy="82" rx="54" ry="13" fill="#48875e55"/><ellipse cx="57" cy="74" rx="50" ry="14" fill="#996449"/>
    ${[19,38,58,77,95].map((x,i)=>flowers(x,[49,39,29,37,50][i],['#fff','#ff8873','#fff7d8','#ffabbd','#fff'][i],1.6)).join('')}
    ${[32,54,78].map((x,i)=>flowers(x,56,i===1?'#ffe478':'#ff8894',1.35)).join('')}
    <path d="M8 70Q56 83 106 70V82Q56 96 8 82Z" fill="#bb754c" stroke="#955837" stroke-width="2"/>
    <path d="M8 70Q56 83 106 70" stroke="#ffc080" stroke-width="5" fill="none"/>`,
    tree: `<ellipse cx="58" cy="88" rx="44" ry="9" fill="#48875e55"/>
    <path d="M41 91Q55 80 50 60L28 42L38 39L54 51L60 28L68 35L65 56L87 41L90 48L65 68Q62 83 76 91Q58 88 41 91" fill="#97623e"/>
    ${[[32,44,27,'#398162'],[78,42,29,'#398162'],[56,26,26,'#8fce68'],[28,34,23,'#7dbf63'],[83,33,22,'#65ae55'],[54,42,23,'#5ba553']].map(([cx,cy,r,fill])=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`).join('')}
    <path d="M15 32q3-10 13-11M42 16q7-7 18-6" stroke="#bde577" stroke-width="6" fill="none" stroke-linecap="round"/>
    ${[[29,39],[67,24],[86,46],[49,52]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#ff8060"/>`).join('')}`
  };
  const landscape = `<svg class="meadow" viewBox="0 0 440 310" preserveAspectRatio="none" aria-hidden="true">
  <defs><linearGradient id="skyHome" x2="0" y2="1"><stop stop-color="var(--sky)"/><stop offset="1" stop-color="var(--mist)"/></linearGradient>
  <linearGradient id="grassHome" x2="0" y2="1"><stop stop-color="#dbed90"/><stop offset="1" stop-color="#8ac578"/></linearGradient></defs>
  <rect width="440" height="310" fill="url(#skyHome)"/>
  <circle cx="250" cy="49" r="36" fill="#fff7c542"/><circle cx="250" cy="49" r="25" fill="#fff8cc"/>
  <circle class="crescent" cx="261" cy="40" r="22" fill="var(--sky)"/>
  ${Array.from({length:22},(_,i)=>`<path class="crescent" d="M${i*79%440} ${i*43%90}v5m-2.5-2.5h5" stroke="#fffad5"/>`).join('')}
  ${[[23,53,1],[147,28,.6],[365,65,.8]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})"><path class="drift" fill="white" d="M0 0q-2-15 18-14c0-22 38-27 43-3q19-7 23 8q15-1 16 9Z"/></g>`).join('')}
  <g class="land"><path d="M0 121Q70 41 144 95Q204 40 260 98Q371 31 440 101V159H0" fill="#87c7bc"/>
  <path d="M0 103Q90 67 214 133Q321 71 440 94V160H0" fill="#76b695"/>
  ${Array.from({length:26},(_,i)=>`<circle cx="${i*18}" cy="${117+Math.sin(i)*6}" r="${14+i%5}" fill="${['#499c79','#60b681','#91ca74'][i%3]}"/>`).join('')}
  <path d="M0 115Q89 97 235 122Q355 95 440 116V310H0" fill="url(#grassHome)"/>
  <path d="M91 149C72 188 224 173 135 310H225C265 173 113 190 108 149" fill="#ffe5aa"/>
  ${Array.from({length:70},(_,i)=>{const x=i*107%440,y=125+i*37%175;return x>90&&x<240?'':`<path d="M${x} ${y}l4 4 3-6" stroke="#639f59" opacity=".55" stroke-width="2" fill="none"/>`}).join('')}
  ${[0,440].map((x,i)=>`<g transform="translate(${x} 310) scale(${i?-1:1} 1)"><path d="M0-58Q24-63 28-37Q63-50 69-21Q100-23 115 0H0" fill="#479870"/>${[8,29,46,63,85].map((v,j)=>flowers(v,-43+j*9,j%2?'#fff':'#ffb198',.75)).join('')}</g>`).join('')}</g></svg>`;
  art.loft = art.house + '<path d="M39 31V17L56 6L73 17V31Z" fill="#ffda90" stroke="#aa583f" stroke-width="2"/><path d="M35 19L56 3L77 19" stroke="#387471" stroke-width="6" fill="none"/><rect x="50" y="15" width="12" height="12" fill="#fffbb8" stroke="#955539" stroke-width="2"/>';
  art.villa = `<ellipse cx="56" cy="91" rx="54" ry="8" fill="#47754d55"/>
    <path d="M12 88V27L39 11L100 21V80L76 95Z" fill="#ce8961"/>
    <path d="M12 88V26L44 7L76 34V95Z" fill="#ffe7ae"/>
    <path d="M5 29L42 3L96 10L110 30L76 39L42 13L8 36Z" fill="#428d89" stroke="#296360" stroke-width="3"/>
    <path d="M43 4L61 29L77 38L110 30L96 10Z" fill="#31716f"/>
    ${[[23,31],[50,34],[23,62],[82,39],[82,63]].map(([x,y])=>`<rect x="${x}" y="${y}" width="13" height="17" rx="3" fill="#fff7a8" stroke="#995b42" stroke-width="2"/><path d="M${x} ${y+8}h13" stroke="#995b42"/>`).join('')}
    <path d="M46 91V71a10 10 0 0 1 20 0v22" fill="#b95841"/><circle cx="61" cy="78" r="2" fill="gold"/>
    <path d="M7 46L80 53M7 56L80 63M16 47v9m12-8v9m12-8v9m12-8v9m12-8v9m12-8v9" stroke="#9e5c3f" stroke-width="3"/>
    ${flowers(13,74,'#fff',.9)}${flowers(91,74,'#ffabac',.8)}`;
  art.pond = `<ellipse cx="57" cy="68" rx="52" ry="25" fill="#639679"/><ellipse cx="57" cy="64" rx="51" ry="24" fill="#73d7eb" stroke="#ebd39d" stroke-width="5"/><path d="M15 65q18-19 49-16M49 79q28 1 41-12" stroke="white" opacity=".7" stroke-width="3" fill="none"/><path d="M56 64q12-13 23-2q-7 10-23 2l-7 6V58" fill="#fe835a"/><ellipse cx="31" cy="54" rx="15" ry="7" fill="#54ae69"/>${flowers(31,44,'#ffb4cc',.65)}`;
  art.lamp = '<ellipse cx="57" cy="90" rx="28" ry="6" fill="#37635255"/><circle class="lantern" cx="57" cy="32" r="31" fill="#ffe58b77"/><path d="M57 44V88M47 88h20" stroke="#43565c" stroke-width="8" stroke-linecap="round"/><path d="M39 21L57 6L75 21L68 47H46Z" fill="#fff5a0" stroke="#43565c" stroke-width="5"/><path d="M36 21H78M57 21V46" stroke="#43565c" stroke-width="4"/>';
  art.swing = '<ellipse cx="57" cy="89" rx="51" ry="7" fill="#42735455"/><path d="M8 88L27 15H87L106 88M17 15H97" stroke="#975a3a" stroke-width="8" stroke-linecap="round" fill="none"/><g class="seat"><path d="M38 15V70H76V15" fill="none" stroke="#fff1bd" stroke-width="4"/><rect x="30" y="67" width="54" height="10" rx="5" fill="#df7053"/></g>';
  art.picnic = '<path d="M4 77L31 40L111 58L83 95Z" fill="#ff947d"/><path d="M13 65L92 83M23 52L102 70M23 80L50 44M43 85L70 49M63 90L90 53" stroke="#fff7df" stroke-width="7" opacity=".7"/><path d="M37 49q15-48 31 0" fill="none" stroke="#955035" stroke-width="5"/><path d="M28 43H79L73 65H34" fill="#cb864a"/><path d="M28 46H79" stroke="#ffcc77" stroke-width="6"/><circle cx="78" cy="68" r="9" fill="#d64736"/><path d="M78 61q2-12 12-7q-2 8-12 7" fill="#3b9757"/>';
  const winterTree = `<g transform="translate(187 57) scale(.64)"><path d="M0 90v18" stroke="#814d30" stroke-width="10"/><path d="M0 0L-29 44H-17L-38 70H-24L-45 95H45L24 70H38L17 44H29Z" fill="#257260"/><path d="M-30 43H30M-38 69H38M-45 94H45" stroke="white" stroke-width="6" stroke-linecap="round"/><path d="M0-15L5-5L17-5L8 3L11 15L0 9L-11 15L-8 3L-17-5L-5-5Z" fill="#ffda63"/><circle cx="-9" cy="31" r="5" fill="#f56950"/><circle cx="12" cy="56" r="5" fill="#ffe28b"/><circle cx="-18" cy="82" r="5" fill="#ef7359"/></g>`;
  let tab = '建設', weather = 'auto', selected = '', notice = '', clockTimer;
  const wallet = () => window.CloudletPet?.homeWallet?.() || { coins: 0, layout: {} };
  const placed = () => {
    const { layout } = wallet();
    return M.decor.filter(d => [0,1,2,3].includes(layout[d.id]));
  };
  function scenery() {
    const c = M.climate(new Date(), weather);
    const effect = ({小雨:'rain',飄雪:'snow',星夜:'firefly'})[c.weather] ||
      ({春:'petal',秋:'leaf'})[c.season];
    const specks = effect ? Array.from({length:effect === 'rain' ? 48 : 15}, (_,i) =>
      `<i style="left:${(i*47)%99}%;top:${(i*31)%94}%;animation-delay:-${i*.37}s"></i>`).join('') : '';
    return `${landscape.replace('</svg>', (c.season === '冬' ? winterTree : '')+'</svg>')}
      <div class="home-fx ${effect || ''}">${specks}</div>`;
  }
  function refreshSky() {
    const scene = dialog?.querySelector('.home-scene');
    if (!scene) return;
    const c = M.climate(new Date(), weather);
    if (scene.dataset.weather === c.weather && scene.dataset.season === c.season) return;
    Object.assign(scene.dataset, c);
    scene.querySelector('.home-sky').innerHTML = scenery();
    dialog.querySelector('.home-climate').textContent = `${c.season}季 · ${c.weather}`;
  }
  function furnish() {
    const { coins, layout } = wallet();
    const item = M.decor.find(d => d.id === selected);
    const owned = item && Object.hasOwn(layout, selected);
    return `<section class="home-store"><div class="home-balance"><b>雲朵幣　${coins}</b><span>購買一次，免費移動</span></div>
    <div class="home-shelf">${M.decor.map(d => `<button data-item="${d.id}" aria-pressed="${d===item}">${picture(d.id)}${d.name}<small>${Object.hasOwn(layout,d.id) ? layout[d.id] === -1 ? '已收藏' : '已擺放' : d.price+' 幣'}</small></button>`).join('')}</div>
    ${item ? `<p>${owned ? '選擇位置，已有物品會互換。' : coins < item.price ? '雲朵幣不足，答題可獲得更多幣。' : '選擇位置，扣除 '+item.price+' 幣並擺放。原物品會收起。'}</p>
    <div class="home-spots">${[0,1,2,3].map(n=>`<button data-slot="${n}" ${(!owned && coins < item.price) || layout[selected] === n ? 'disabled':''}>${n+1} · ${M.decor.find(d=>layout[d.id]===n)?.name || '空地'}</button>`).join('')}
    ${owned && layout[selected] !== -1 ? '<button data-slot="-1">收起</button>' : ''}</div>` : '<p>選一件裝飾，再選草地上的位置。</p>'}
    <div role="status">${notice}</div></section>`;
  }
  const picture = id => `<svg viewBox="0 0 114 100" aria-hidden="true">${art[id]}</svg>`;
  function label() {
    load();
    return stateLabel();
  }
  function stateLabel() {
    if (!state) return '家園 · 存檔待確認';
    if (issue) return '家園 · 儲存待確認';
    if (state.latest) return `家園 · ${M.byId(state.latest).name}完成了`;
    if (state.active) return `家園 · ${M.byId(state.active.id).name} ${state.active.progress}/${M.byId(state.active.id).need}`;
    return '雲寶家園';
  }
  function updateEntry() {
    const b = document.getElementById('petHomeBtn');
    if (b) b.textContent = issue ? '家園 · 存檔待確認' : stateLabel();
  }
  function close() { if (dialog?.open) dialog.close(); }
  function open() {
    if (!on() || dialog?.open) return;
    load();
    tab = '建設'; selected = notice = '';
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.id = 'petHome';
      dialog.setAttribute('aria-labelledby', 'homeTitle');
      dialog.innerHTML = '<header class="home-header"><div><h2 id="homeTitle">雲寶家園</h2><p>一起學習，慢慢有個家。</p></div><button type="button" data-close aria-label="收起家園" autofocus>×</button></header><div class="home-content"></div><footer><button type="button" data-close>回去刷題</button></footer>';
      dialog.addEventListener('keydown', e => e.stopPropagation());
      dialog.addEventListener('change', e => {
        if (!e.target.matches('.home-tools select')) return;
        weather = e.target.value;
        refreshSky();
      });
      dialog.addEventListener('click', e => {
        const button = e.target.closest('[data-panel],[data-item],[data-slot]');
        if (button && state) {
          const { panel, item, slot } = button.dataset;
          notice = '';
          if (panel) tab = panel;
          if (item) selected = item;
          if (slot !== undefined) {
            notice = window.CloudletPet.arrangeHome(selected, Number(slot))
              ? (slot === '-1' ? '已收起。' : '已擺放。') : '無法儲存，請確認餘額與儲存空間。';
          }
          render();
          dialog.querySelector(panel ? '[aria-pressed=true][data-panel]' : '[aria-pressed=true][data-item]')?.focus({preventScroll:true});
          return;
        }
        if (e.target.closest('[data-close]')) close();
        const choice = e.target.closest('[data-project]');
        if (choice && load()) {
          commit(M.choose(state, choice.dataset.project)); render();
          dialog.querySelector('[data-close]').focus(); updateEntry();
        }
        const visit = e.target.closest('[data-visit]');
        if (visit) interact(visit.dataset.visit);
        if (e.target === dialog) {
          const r = dialog.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
        }
      });
      dialog.addEventListener('close', () => {
        clearTimeout(actorTimer); clearInterval(wanderTimer); clearInterval(clockTimer);
        document.body.style.overflow = bodyOverflow;
        document.dispatchEvent(new CustomEvent('pet:homeClosed'));
        document.getElementById('pet')?.focus({ preventScroll: true });
      });
      document.body.appendChild(dialog);
    }
    render(); bodyOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; dialog.showModal();
    document.dispatchEvent(new CustomEvent('pet:homeOpened'));
    if (state?.latest) {
      interact(M.upgrades.includes(M.byId(state.latest)) ? 'house' : state.latest);
      if (!commit({ ...state, latest: null })) render();
      updateEntry();
    }
    clockTimer = setInterval(refreshSky, 60000);
    wanderTimer = setInterval(() => {
      if (!state || tab !== '建設' || document.hidden) return;
      const places = [...M.projects.filter(d => state.built.includes(d.id)), ...placed()];
      if (places.length) interact(places[Math.floor(Math.random() * places.length)].id, true);
    }, 12000);
  }
  function construction(p) {
    const options = M.options(state);
    if (!p && !options.length) return '<p class="home-finished">雙層別墅完工了！點點家裡的設施，看看雲寶在忙什麼。</p>';
    const project = p ? `<section class="home-progress"><div><strong>正在建造${p.name}</strong><span>${state.active.progress} / ${p.need} 題</span></div><progress value="${state.active.progress}" max="${p.need}" aria-label="${p.name}建設進度"></progress><p>再答對 ${p.need - state.active.progress} 題就完工了。</p></section>`
      : `<section class="home-choices"><h3>${M.upgrades.includes(options[0]) ? '升級小屋' : '想先蓋哪一個？'}</h3>${options.map(item => `<button type="button" data-project="${item.id}">${picture(item.id)}<strong>${item.name}</strong><span class="home-cost">答對 ${item.need} 題</span></button>`).join('')}</section>`;
    return project + '<p class="home-note">練習與模擬考答對都會累積，同科同題每天計入一次。</p>';
  }
  function render() {
    if (!dialog) return;
    clearTimeout(actorTimer);
    const content = dialog.querySelector('.home-content');
    if (!state) { content.innerHTML = `<p role="alert">${issue}</p>`; return; }
    const p = state.active && M.byId(state.active.id);
    const house = state.built.includes('villa') ? 'villa' : state.built.includes('loft') ? 'loft' : 'house';
    const { layout } = wallet();
    content.innerHTML = `<div class="home-scene" aria-label="雲寶的小天地">
      <div class="home-sky" aria-hidden="true"></div>
      ${M.projects.map(item => state.built.includes(item.id)
        ? `<button type="button" class="home-building home-${item.id}" data-visit="${item.id}" aria-label="${item.action}">${picture(item.id === 'house' ? house : item.id)}</button>`
        : p?.id === item.id ? `<div class="home-building home-${item.id} home-building-pending" aria-hidden="true">${picture(item.id)}<span>建造中</span></div>` : '').join('')}
      ${placed().map(d => `<button class="home-building home-decor" style="--slot:${layout[d.id]}" data-visit="${d.id}" aria-label="${d.name}">${picture(d.id)}</button>`).join('')}
      ${tab === '佈置' ? '<div class="home-numbers" aria-hidden="true"><b>1</b><b>2</b><b>3</b><b>4</b></div>' : ''}
      <div class="home-actor" aria-hidden="true"></div>
      </div><p class="home-story" role="status">${state.built.length || placed().length ? '點點家裡的設施，陪雲寶待一會兒。' : '一起把這片草地變成家吧。'}</p>
      ${issue ? `<p class="home-error" role="alert">${issue}</p>` : ''}
      <div class="home-tools">${['建設','佈置'].map(t=>`<button data-panel="${t}" aria-pressed="${tab===t}">${t}</button>`).join('')}
      <label><span class="home-climate"></span> ▾<select aria-label="家園天氣">${['auto','晴天','小雨','夕陽','星夜','飄雪'].map(w=>`<option value="${w}" ${weather===w?'selected':''}>${w==='auto'?'隨時間變化':w}</option>`).join('')}</select></label></div>
      ${tab === '建設' ? construction(p) : furnish()}`;
    refreshSky();
    syncCompanion();
  }
  function syncCompanion() {
    const actor = dialog?.querySelector('.home-actor');
    if (!actor) return;
    const view = window.CloudletPet?.appearance();
    actor.innerHTML = view ? `<div class="home-companion ${view.className}">${view.html}</div><span class="home-action-mark"></span>` : '☁';
    if (!view) return;
    const worn = actor.querySelector('.pet-worn');
    for (const a of view.worn) {
      const span = document.createElement('span');
      span.className = `worn wslot-${a.slot}`; span.dataset.accessory = a.id; span.textContent = a.e;
      worn.appendChild(span);
    }
    actor.dataset.stage = view.stage;
    actor.dataset.side = view.worn.find(a => a.slot === 'side')?.id || '';
    if (dialog.open && actor.dataset.place) interact(actor.dataset.place);
  }
  function interact(id, wandering = false) {
    const decor = placed().find(d => d.id === id);
    if (!dialog?.open || !state || (!decor && !state.built.includes(id))) return;
    const actor = dialog.querySelector('.home-actor');
    actor.style.removeProperty('left');
    if (decor) actor.style.left = 'calc(' + (12.5 + 25 * wallet().layout[id]) + '% - 27px)';
    const action = decor ? { ...decor, kind: id } :
      wandering && id === 'garden' ? { kind: 'plant', mark: '🌱', line: '雲寶在花圃裡種下了一顆種子。' } :
      M.activity(id, actor.dataset.side, Number(actor.dataset.stage));
    clearTimeout(actorTimer);
    actor.dataset.place = id; actor.classList.remove('home-acting');
    actor.dataset.activity = action.kind;
    actor.closest('.home-scene').dataset.activity = action.kind;
    dialog.querySelector('.home-story').textContent = action.line;
    actorTimer = setTimeout(() => {
      if (!dialog.open) return;
      actor.classList.add('home-acting');
      const mark = actor.querySelector('.home-action-mark');
      if (mark) mark.textContent = action.mark;
    }, 700);
  }
  function study(answers) {
    if (!on()) return;
    if (!load()) { updateEntry(); if (dialog?.open) render(); return; }
    const next = M.credit(state, answers, M.localDay());
    if (next === state) return;
    const completed = next.latest && next.latest !== state.latest;
    const stored = commit(next);
    updateEntry();
    if (dialog?.open) render();
    if (stored && completed) document.dispatchEvent(new CustomEvent('pet:homeBuilt', { detail: { name: M.byId(next.latest).name } }));
  }
  document.addEventListener('quiz:answered', e => study([e.detail || {}]));
  document.addEventListener('quiz:examDone', e => study((e.detail?.answers || []).map(a => ({ ...a, exam: e.detail.exam }))));
  document.addEventListener('pet:toggled', e => { if (!e.detail?.on) close(); });
  document.addEventListener('quiz:examStart', close);
  document.addEventListener('pet:appearanceChanged', () => { if (dialog?.open) syncCompanion(); });
  document.addEventListener('pet:walletChanged', () => { if (dialog?.open) render(); });
  window.addEventListener('storage', e => {
    if (e.key === KEY) { load(); updateEntry(); if (dialog?.open) render(); }
    if (e.key === 'app_pet_enabled' && !on()) close();
  });
  window.CloudletHome = { open, label };
})();
