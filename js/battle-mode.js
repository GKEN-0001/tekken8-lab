/**
 * 対戦モード（v2.3）
 * 既存の記録を読み取って表示するだけなので、メモや添付の移行は不要。
 * ★・表示設定・短文メモのみ別の保存キーに保存する。
 */
const BATTLE_SETTINGS_KEY = 'tekken8-lab-battle-settings-v23';
function battleSettings() {
  try { return JSON.parse(localStorage.getItem(BATTLE_SETTINGS_KEY) || '{}') || {}; }
  catch { return {}; }
}
function saveBattleSetting(key, value) {
  const settings = battleSettings();
  if (!value.pinned && !value.hidden && !value.summary) delete settings[key];
  else settings[key] = value;
  localStorage.setItem(BATTLE_SETTINGS_KEY, JSON.stringify(settings));
}

// 未指定と「共通」はどの自キャラでも表示する。相手キャラ共通も対象。
function battleOwnMatches(value, my) {
  return !my || !value || value === '共通' || value === my;
}
function battleOpponentMatches(value, opponent) {
  return !value || value === '共通' || value === opponent;
}
function battleScopeLabel(my, opponent) {
  return (my || '共通') + (!opponent || opponent === '共通' ? ' / 相手共通' : '');
}
function battlePairs(data) {
  return Object.entries(data).flatMap(([key, value]) => {
    try {
      const pair = JSON.parse(key);
      return Array.isArray(pair) && pair.length === 2 ? [{ pair, value }] : [];
    } catch { return []; }
  });
}

// プレイヤーの記録とキャラ対策をその場で参照する。コピーは作成しない。
function collectBattleEntries(player, opponent, my) {
  const all = labRecords();
  const entries = [];
  const scope = r => battleOwnMatches(r.my, my) && battleOpponentMatches(r.opponent, opponent);
  function add(type, key, title, body, own, opp, extra = {}) {
    entries.push({ type, key: JSON.stringify([type, ...key]), title: title || '無題',
      body: String(body || ''), own, opp, ...extra });
  }
  for (const r of (all.players || []).filter(r => (r.title || '') === player && scope(r))) {
    add('player', ['record', r.id], '相手の癖・対策',
      [r.habit && '癖：' + r.habit, r.note && '対策：' + r.note].filter(Boolean).join('\n'),
      r.my, r.opponent, { updated: r.updated,tables:r.tables,habit:r.habit||'',counter:r.note||'' });
  }
  for (const tab of ['notes', 'characters']) {
    for (const r of (all[tab] || []).filter(scope)) {
      add('note', [tab, r.id], r.title, r.note, r.my, r.opponent,
        { source: tab === 'notes' ? '対策メモ' : 'キャラ対策', updated: r.updated,tables:r.tables });
    }
  }
  for (const { pair: [own, opp], value } of battlePairs(getAllMatchupNotes())) {
    const tables=legacyMemoTables('free',own,opp);
    if ((value || tables.length) && scope({ my: own, opponent: opp }))
      add('note', ['free', own, opp], '自由メモ', value, own, opp, { source: 'キャラ対策',tables });
  }
  for (const { pair: [own, opp], value } of battlePairs(getAllCategoryNotes())) {
    if (!value || !scope({ my: own, opponent: opp })) continue;
    for (const category of MATCHUP_CATEGORIES) {
      const tables=legacyMemoTables('category',own,opp,category.id);
      if (value[category.id] || tables.length) add('note', ['category', own, opp, category.id], category.name,
        value[category.id], own, opp, { source: 'キャラ対策',tables });
    }
  }
  for (const { pair: [own, opp], value } of battlePairs(getAllPunishmentData())) {
    if (!Array.isArray(value) || !scope({ my: own, opponent: opp })) continue;
    for (const r of value) {
      add('punish', [own, opp, r.id], [r.moveName, r.command].filter(Boolean).join(' / '),
        r.note, own, opp, { frames: String(r.guardFrames ?? ''), punish: r.punishMove || '',
          updated: r.updatedAt || r.createdAt,tables:r.tables });
    }
  }
  return entries.sort((a,b) => String(b.updated || '').localeCompare(String(a.updated || '')));
}

// 原文の冒頭を使う。AIによる推測・フレームなどの自動変更はしない。
function battleExcerpt(text, length = 100) {
  const value = String(text || '').trim().replace(/\s+/g, ' ');
  const letters = Array.from(value);
  return letters.length > length ? letters.slice(0, length).join('') + '…' : value;
}
function battleTypeLabel(e) {
  return e.type === 'player' ? 'プレイヤー' : e.type === 'punish' ? '確反' : e.source || '対策メモ';
}
function battleSearchText(e, settings) {
  return [e.title, e.body, e.own, e.opp, e.frames, e.punish, settings?.summary,memoTableText(e.tables)]
    .join(' ').normalize('NFKC').toLowerCase();
}

// 癖と対応を独立した段にして、入力者の改行をそのまま残す。
// 対戦用の短文を設定済みの場合は短文を優先し、原文を開いて確認できる。
function renderBattlePlayerText(entry,summary='') {
  const root=labEl('div',undefined,'battle-player-text');
  const original=labEl('div',undefined,'battle-player-fields');
  for(const [label,text,kind] of [['相手の癖',entry.habit,'habit'],['対策',entry.counter,'counter']]){
    if(!String(text||'').trim())continue;
    const block=labEl('div',undefined,'battle-player-field battle-player-'+kind);
    block.append(labEl('strong',label,'battle-player-label'),labEl('p',String(text),'battle-body'));
    original.append(block);
  }
  if(summary){
    root.append(labEl('p',summary,'battle-body'));
    if(original.children.length){
      const detail=labEl('details',undefined,'battle-player-original');
      detail.append(labEl('summary','癖・対策の原文を表示'),original);root.append(detail);
    }
  }else if(original.children.length)root.append(original);
  return root;
}

function renderBattleDetail(shell, chars, context) {
  let { player, opponent, my, mode, onMy, onMode, onBack, onPlayers, onOpponent } = context;
  const commonScope = r => battleOwnMatches(r.my, my) && battleOpponentMatches(r.opponent, opponent);
  const all = labRecords();
  const relevant = [
    ...((all.players || []).filter(r => (r.title || '') === player)),
    ...(all.notes || []), ...(all.characters || [])
  ].filter(r => battleOpponentMatches(r.opponent, opponent));
  // 既存データにだけ残っている自キャラも選択可能。
  const legacyOwn = [getAllMatchupNotes(), getAllCategoryNotes(), getAllPunishmentData()]
    .flatMap(data => battlePairs(data).filter(({pair}) => battleOpponentMatches(pair[1], opponent)).map(({pair}) => pair[0]));
  const own = [...new Set(['', '共通', ...(charPrefs().own || chars.myCharacters),
    my, ...relevant.map(r => r.my || ''), ...legacyOwn])].filter(x => typeof x === 'string');

  const root = labEl('section', undefined, mode === 'battle' ? 'battle-screen' : 'battle-normal');
  const top = labEl('div', undefined, 'battle-top');
  const nav = labEl('div', undefined, 'battle-nav');
  nav.append(labButton('‹ キャラ一覧', onBack), labButton('プレイヤー一覧', onPlayers));
  const switcher = labButton(mode === 'battle' ? '通常・編集' : '⚡ 対戦モード', () => onMode(mode === 'battle' ? 'normal' : 'battle'));
  switcher.className = 'battle-switch';
  nav.append(switcher); top.append(nav);
  const heading = labEl('div', undefined, 'battle-match-title');
  heading.append(labEl('span', player || 'プレイヤー未分類'), labEl('h3', opponent || 'プレイヤー共通'));
  top.append(heading);
  const picker = labEl('div', undefined, 'battle-own');
  picker.append(labEl('span', '自キャラ'));
  const ownOptions = labEl('div', undefined, 'battle-own-options');
  for (const n of own) {
    const b = labButton(n || 'すべて', () => onMy(n));
    b.setAttribute('aria-pressed', String(n === my));
    ownOptions.append(b);
  }
  picker.append(ownOptions); top.append(picker); root.append(top);
  shell.append(root);

  if (mode === 'battle') {
    const entries = collectBattleEntries(player, opponent, my);
    const settings = battleSettings();
    const visible = entries.filter(e => !settings[e.key]?.hidden);
    let filter = 'all';
    const filters = [
      ['all', 'すべて', () => true],
      ['pinned', '★ 重要', e => settings[e.key]?.pinned],
      ['player', '相手の癖', e => e.type === 'player'],
      ['note', 'キャラ対策', e => e.type === 'note'],
      ['punish', '確反', e => e.type === 'punish']
    ];
    const search = labEl('input'); search.type = 'search'; search.placeholder = '技名・コマンド・対策を検索';
    search.setAttribute('aria-label', '対戦メモ検索');
    const controls = labEl('div', undefined, 'battle-filter');
    const list = labEl('div', undefined, 'battle-list');
    const filterButtons = filters.map(([id, label, test]) => {
      const b = labButton(label + ' ' + visible.filter(test).length, () => { filter = id; refresh(); });
      controls.append(b); return b;
    });
    top.append(search, controls);
    const wrap = labEl('div', undefined, 'battle-scroll'); wrap.append(list); root.append(wrap);
    function refresh() {
      filterButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(filters[i][0] === filter)));
      const test = filters.find(f => f[0] === filter)[2];
      const q = search.value.trim().normalize('NFKC').toLowerCase();
      const results = visible.filter(e => test(e) && battleSearchText(e, settings[e.key]).includes(q));
      const groups = [
        ['★ 最重要', e => !!settings[e.key]?.pinned],
        ['プレイヤー対策', e => e.type === 'player' && !settings[e.key]?.pinned],
        ['キャラ共通・個別対策', e => e.type === 'note' && !settings[e.key]?.pinned],
        ['確定反撃', e => e.type === 'punish' && !settings[e.key]?.pinned]
      ];
      list.replaceChildren();
      if (!results.length) {
        list.append(labEl('p', q ? '該当する対策がありません。' : '表示する対策がありません。通常・編集から登録・表示設定できます。', 'battle-empty'));
        return;
      }
      for (const [label, testGroup] of groups) {
        const group = results.filter(testGroup);
        if (!group.length) continue;
        const section = labEl('section', undefined, 'battle-section');
        section.append(labEl('h4', label + ' (' + group.length + ')'));
        for (const e of group) {
          const row = labEl('article', undefined, 'battle-row' + (e.type === 'punish' ? ' battle-punish' : ''));
          const left = labEl('div', undefined, 'battle-row-main');
          const title = labEl('strong', e.title);
          left.append(title);
          if (e.type === 'punish') {
            const command = labEl('div', undefined, 'battle-punish-line');
            command.append(labEl('span', e.frames || 'F未登録', 'battle-frames'), labEl('strong', '→ ' + (e.punish || '確反未登録')));
            left.append(command);
          }
          if(e.type==='player')left.append(renderBattlePlayerText(e,settings[e.key]?.summary));
          else {const text=settings[e.key]?.summary||battleExcerpt(e.body);if(text)left.append(labEl('p',text,'battle-body'));}
          // 検索時は一致したセルが折りたたまれて見えなくならないよう全行を表示。
          left.append(renderMemoTables(e.tables,!q));
          row.append(left, labEl('small', battleScopeLabel(e.own,e.opp) + ' · ' + battleTypeLabel(e), 'battle-scope'));
          section.append(row);
        }
        list.append(section);
      }
      wrap.scrollTop = 0;
    }
    search.oninput = refresh; refresh();
    return;
  }

  // 通常モード：従来の編集機能と、対戦表示のカスタマイズを残す。
  const normalNav = labEl('div', undefined, 'battle-normal-nav');
  const area = labEl('div');
  root.append(normalNav, area);
  let current = 'player';
  const tabs = [['player','プレイヤー対策'], ['note','キャラのメモ'], ['settings','対戦表示設定']];
  const buttons = tabs.map(([id,label]) => {
    const b = labButton(label, () => { current = id; drawNormal(); });
    normalNav.append(b); return b;
  });
  function drawNormal() {
    buttons.forEach((b,i) => b.setAttribute('aria-pressed',String(tabs[i][0] === current)));
    area.replaceChildren();
    if (current === 'settings') { area.append(createBattleSettingsPanel(player,opponent,my)); return; }
    if (current === 'player') {
      area.append(createLabRecordsPanel('players',chars,{
        player,my,opponent,match:r => (r.title || '') === player && commonScope(r),
        onSaved:(r,previous)=>{if(r.opponent!==opponent&&r.opponent!==previous?.opponent)onOpponent?.(r.opponent||'');}
      }));
      return;
    }
    // 対策メモは直接同じ保存データを編集するため、元タブにも反映される。
    area.append(createLabRecordsPanel('notes',chars,{
      my,opponent,heading:'対策メモ（キャラ別）',match:commonScope
    }));
    const other = labEl('details', undefined, 'battle-detail');
    other.append(labEl('summary','キャラ対策の添付付きメモ'));
    other.ontoggle = () => {
      if (other.open && other.children.length === 1) other.append(createLabRecordsPanel('characters',chars,{
        my,opponent,match:commonScope
      }));
    };
    area.append(other);
    // 既存の自由メモ、項目別メモ、確反は、元の編集画面を必要時だけ開く。
    const legacy = labEl('details',undefined,'battle-detail');
    legacy.append(labEl('summary','自由メモ・項目別対策・確定反撃'));
    legacy.ontoggle = () => {
      if (!legacy.open || legacy.children.length > 1) return;
      const values = [getAllMatchupNotes(),getAllCategoryNotes(),getAllPunishmentData()]
        .flatMap(data => battlePairs(data)).filter(({pair}) => commonScope({my: pair[0],opponent: pair[1]}));
      const pairs = [...new Map(values.map(({pair})=>[JSON.stringify(pair),pair])).values()];
      if (!pairs.length) legacy.append(labEl('p','登録済みの自由メモ・確定反撃はありません。キャラ対策タブから新規登録できます。'));
      for (const [a,b] of pairs) {
        const d=labEl('details',undefined,'battle-detail');
        d.append(labEl('summary',(a||'共通')+' × '+(b||'共通')));
        d.ontoggle=()=>{if(d.open && d.children.length===1)d.append(createMatchupMemo(a,b),createCategoryMemoArea(a,b),createPunishmentList(a,b));};
        legacy.append(d);
      }
    };
    area.append(legacy);
  }
  drawNormal();
}

// ★、非表示、短い対戦用メモを個別に設定する。原文は上書きしない。
function createBattleSettingsPanel(player, opponent, my) {
  const panel = labEl('section',undefined,'battle-settings');
  panel.append(labEl('p','★は最上部に表示。非表示にしても元のメモは消えません。短文が空なら原文の冒頭を表示します。'));
  const entries = collectBattleEntries(player,opponent,my);
  const search = labEl('input'); search.type='search';search.placeholder='設定する対策を検索';search.setAttribute('aria-label','表示設定検索');
  const items = labEl('div',undefined,'battle-settings-list'); panel.append(search,items);
  const status = labEl('p');status.setAttribute('role','status');panel.append(status);
  function draw(){
    items.replaceChildren();
    const settings = battleSettings();
    const q=search.value.trim().normalize('NFKC').toLowerCase();
    const results=entries.filter(e=>battleSearchText(e,settings[e.key]).includes(q));
    if(!results.length)items.append(labEl('p','該当する記録はありません。'));
    for(const e of results){
      const state={...settings[e.key]};
      const card=labEl('article',undefined,'battle-setting-card');
      card.append(labEl('strong',e.title),labEl('small',battleTypeLabel(e)+' · '+battleScopeLabel(e.own,e.opp)));
      if(e.type==='punish')card.append(labEl('p',(e.frames||'F未登録')+' → '+(e.punish||'確反未登録')));
      if(e.type==='player')card.append(renderBattlePlayerText(e));
      else if(e.body)card.append(labEl('p',battleExcerpt(e.body,180)));
      if(e.tables?.length)card.append(renderMemoTables(e.tables,true));
      const opts=labEl('div',undefined,'battle-setting-options');
      const pin=labButton(state.pinned?'★ 重要':'☆ 重要にする',()=>{state.pinned=!state.pinned;persist();});
      const hide=labButton(state.hidden?'非表示中':'表示中',()=>{state.hidden=!state.hidden;persist();});
      const input=labEl('textarea');input.rows=2;input.maxLength=120;input.placeholder='対戦用の短文（任意・120文字以内）';input.value=state.summary||'';input.setAttribute('aria-label',e.title+'の対戦用短文');
      const save=labButton('短文を保存',()=>{state.summary=input.value.trim();persist();});
      function persist(){
        try{saveBattleSetting(e.key,state);pin.textContent=state.pinned?'★ 重要':'☆ 重要にする';hide.textContent=state.hidden?'非表示中':'表示中';
          pin.setAttribute('aria-pressed',String(!!state.pinned));hide.setAttribute('aria-pressed',String(!!state.hidden));status.textContent='対戦表示設定を保存しました。';}
        catch(err){status.textContent='保存に失敗しました：'+err.message;}
      }
      pin.setAttribute('aria-pressed',String(!!state.pinned));hide.setAttribute('aria-pressed',String(!!state.hidden));
      opts.append(pin,hide);card.append(opts,input,save);items.append(card);
    }
  }
  search.oninput=draw;draw();return panel;
}
