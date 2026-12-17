/**
 * v2.4 メモ用の表。
 * 表はHTMLではなくJSONで保存する。既存メモの文字列と添付IDはそのまま。
 */
const MEMO_TABLES_KEY = 'tekken8-lab-memo-tables-v24';
const MEMO_TABLE_LIMIT = {tables:10,rows:100,cols:20};
function normalizeMemoTables(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(t=>t && Array.isArray(t.headers) && t.headers.length && Array.isArray(t.rows)).map(t=>{
    const headers=t.headers.map(v=>String(v??''));
    return {title:String(t.title??''),headers,rows:t.rows.filter(Array.isArray).map(row=>headers.map((_,i)=>String(row[i]??'')))};
  });
}
function memoTableText(value) {
  return normalizeMemoTables(value).flatMap(t=>[t.title,...t.headers,...t.rows.flat()]).join(' ');
}
function legacyMemoTables(type,my,opponent,category) {
  const all=JSON.parse(localStorage.getItem(MEMO_TABLES_KEY)||'{}');
  return normalizeMemoTables(all[JSON.stringify([type,my,opponent,...(category?[category]:[])])]);
}
// 自由メモ・項目別メモの既存保存キーを変えず、表だけ別のキーに追加する。
function saveLegacyMemoTables(type,my,opponent,category,tables) {
  const all=JSON.parse(localStorage.getItem(MEMO_TABLES_KEY)||'{}');
  const key=JSON.stringify([type,my,opponent,...(category?[category]:[])]);
  const data=normalizeMemoTables(tables);
  if(data.length)all[key]=data;else delete all[key];
  localStorage.setItem(MEMO_TABLES_KEY,JSON.stringify(all));
}
// 文字・表の保存をまとめる。片方が失敗した場合は両方を元に戻す。
function commitLegacyMemo(type,my,opp,category,text,tables,remove=false) {
  const key=type==='free'?STORAGE_KEY:CATEGORY_STORAGE_KEY;
  const prev=[localStorage.getItem(key),localStorage.getItem(MEMO_TABLES_KEY)];
  try {
    if(type==='free') remove?deleteMatchupNote(my,opp):saveMatchupNote(my,opp,text);
    else remove?deleteCategoryNote(my,opp,category):saveCategoryNote(my,opp,category,text);
    saveLegacyMemoTables(type,my,opp,category,remove?[]:tables);
  } catch(e) {
    // 保存容量不足等でも、既存データを可能な限り維持する。
    [key,MEMO_TABLES_KEY].forEach((k,i)=>{try{if(prev[i]===null)localStorage.removeItem(k);else localStorage.setItem(k,prev[i]);}catch{}});
    throw e;
  }
}

// Excelなどからコピーしたタブ区切り文字列を解析する（引用符内の改行にも対応）。
function parseMemoTablePaste(text) {
  const rows=[];let row=[],cell='',quoted=false;
  const input=String(text).replace(/\r\n/g,'\n').replace(/\r/g,'\n');
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(c==='"'&&quoted&&input[i+1]==='"'){cell+='"';i++;continue;}
    if(c==='"'&&(quoted||cell==='')){quoted=!quoted;continue;}
    if(!quoted&&(c==='\t'||c==='\n')){
      row.push(cell);cell='';
      if(c==='\n'){rows.push(row);row=[];}
    }else cell+=c;
  }
  if(row.length||cell||!rows.length){row.push(cell);rows.push(row);}
  if(quoted)throw Error('引用符が閉じていません。表をコピーし直してください。');
  const width=rows.reduce((max,r)=>Math.max(max,r.length),0);
  if(width>MEMO_TABLE_LIMIT.cols||rows.length>MEMO_TABLE_LIMIT.rows+1)throw Error('1つの表は20列・100データ行までです。');
  if(rows.every(r=>r.every(c=>!c.trim())))throw Error('表の内容を貼り付けてください。');
  return {title:'',headers:Array.from({length:width},(_,i)=>rows[0][i]??''),rows:rows.slice(1).map(r=>Array.from({length:width},(_,i)=>r[i]??''))};
}
// 閲覧用。対戦モードでも行列が読めるよう横スクロールを維持する。
function renderMemoTables(value,compact=false) {
  const root=labEl('div',undefined,'memo-tables-view'+(compact?' memo-tables-compact':''));
  for(const t of normalizeMemoTables(value)){
    const box=labEl('div',undefined,'memo-table-block');
    if(t.title)box.append(labEl('strong',t.title,'memo-table-title'));
    const scroll=labEl('div',undefined,'memo-table-scroll');
    scroll.setAttribute('tabindex','0');scroll.setAttribute('aria-label',t.title||'対策表');
    const table=labEl('table',undefined,'memo-grid');
    const head=labEl('thead'), hr=labEl('tr');
    t.headers.forEach(s=>{const th=labEl('th',s);th.scope='col';hr.append(th);});
    head.append(hr);const body=labEl('tbody');
    function paint(count){body.replaceChildren();for(const r of t.rows.slice(0,count)){const tr=labEl('tr');r.forEach(c=>tr.append(labEl('td',c)));body.append(tr);}}
    paint(compact?4:t.rows.length);table.append(head,body);scroll.append(table);box.append(scroll);
    if(compact&&t.rows.length>4){let expanded=false;const button=labButton('残り '+(t.rows.length-4)+' 行を表示',()=>{expanded=!expanded;paint(expanded?t.rows.length:4);button.textContent=expanded?'折りたたむ':'残り '+(t.rows.length-4)+' 行を表示';button.setAttribute('aria-expanded',String(expanded));});button.setAttribute('aria-expanded','false'); box.append(button);}
    root.append(box);
  }
  root.hidden=!root.children.length;
  return root;
}

// 行・列を自由に追加、削除、並べ替えできる編集UI。
// 親の「保存」ボタンを押すまでは一切保存データを変更しない。
function createMemoTableEditor(initial=[]) {
  let tables=normalizeMemoTables(initial);
  const root=labEl('section',undefined,'memo-tables-editor');
  const toolbar=labEl('div',undefined,'memo-table-toolbar');
  const list=labEl('div',undefined,'memo-table-editor-list');
  const status=labEl('p',undefined,'memo-table-status');status.setAttribute('role','status');
  const pasteBox=labEl('div',undefined,'memo-table-paste');pasteBox.hidden=true;
  const paste=labEl('textarea');paste.rows=4;paste.placeholder='Excelでコピーした表をここに貼り付け';paste.setAttribute('aria-label','Excelの表を貼り付け');
  function newTable(){return {title:'',headers:['相手の行動','自分の対応'],rows:[['',''],['','']]};}
  function add(t){if(tables.length>=MEMO_TABLE_LIMIT.tables){status.textContent='1メモに10個まで表を追加できます。';return false;}tables.push(t);draw();return true;}
  toolbar.append(labButton('＋ 表を追加',()=>add(newTable())),labButton('Excelから貼り付け',()=>{pasteBox.hidden=!pasteBox.hidden;if(!pasteBox.hidden)paste.focus();}));
  pasteBox.append(labEl('p','コピーした範囲の1行目を列名として取り込みます。'),paste,
    labButton('表として挿入',()=>{try{if(add(parseMemoTablePaste(paste.value))){paste.value='';pasteBox.hidden=true;status.textContent='表を挿入しました。メモを保存してください。';}}catch(e){status.textContent=e.message;}}),
    labButton('閉じる',()=>{pasteBox.hidden=true;}));
  // セル編集以外の操作ボタンは、フォームを送信しない。
  function action(label,fn,disabled=false,title='') {const b=labButton(label,fn);b.disabled=disabled;if(title){b.title=title;b.setAttribute('aria-label',title);}return b;}
  function move(array,from,to){const [item]=array.splice(from,1);array.splice(to,0,item);}
  function draw(){
    list.replaceChildren();
    tables.forEach((t,idx)=>{
      const box=labEl('div',undefined,'memo-table-block');
      const title=labEl('input');title.type='text';title.value=t.title;title.placeholder='表のタイトル（任意）';title.setAttribute('aria-label','表 '+(idx+1)+' のタイトル');title.oninput=()=>{t.title=title.value;};
      const controls=labEl('div',undefined,'memo-table-toolbar');
      controls.append(action('＋ 行',()=>{t.rows.push(t.headers.map(()=>''));draw();},t.rows.length>=MEMO_TABLE_LIMIT.rows),
        action('＋ 列',()=>{t.headers.push('項目 '+(t.headers.length+1));t.rows.forEach(r=>r.push(''));draw();},t.headers.length>=MEMO_TABLE_LIMIT.cols),
        action('表を削除',()=>{if(confirm('この表を削除しますか？（メモを保存すると反映されます）')){tables.splice(idx,1);draw();}}));
      const scroll=labEl('div',undefined,'memo-table-scroll');
      scroll.setAttribute('aria-label','表 '+(idx+1)+' の編集');
      const table=labEl('table',undefined,'memo-grid memo-grid-edit');
      const head=labEl('thead'),hr=labEl('tr');
      hr.append(labEl('th','行'));
      t.headers.forEach((label,j)=>{
        const th=labEl('th');const input=labEl('input');input.type='text';input.value=label;input.placeholder='列名';input.setAttribute('aria-label','列 '+(j+1)+' の名前');input.oninput=()=>{t.headers[j]=input.value;};
        const ops=labEl('div',undefined,'memo-cell-actions');
        const shift=delta=>{move(t.headers,j,j+delta);t.rows.forEach(r=>move(r,j,j+delta));draw();};
        ops.append(action('←',()=>shift(-1),j===0,'列 '+(j+1)+' を左へ'),action('→',()=>shift(1),j===t.headers.length-1,'列 '+(j+1)+' を右へ'),
          action('×',()=>{if(confirm('この列と入力内容を削除しますか？')){t.headers.splice(j,1);t.rows.forEach(r=>r.splice(j,1));draw();}},t.headers.length<=1,'列 '+(j+1)+' を削除'));
        th.append(input,ops);hr.append(th);
      });
      head.append(hr);const body=labEl('tbody');
      t.rows.forEach((r,i)=>{
        const tr=labEl('tr');const rowHeader=labEl('th',String(i+1));rowHeader.scope='row';
        const ops=labEl('div',undefined,'memo-row-actions');
        ops.append(action('↑',()=>{move(t.rows,i,i-1);draw();},i===0,'行 '+(i+1)+' を上へ'),
          action('↓',()=>{move(t.rows,i,i+1);draw();},i===t.rows.length-1,'行 '+(i+1)+' を下へ'),
          action('×',()=>{if(confirm('この行を削除しますか？')){t.rows.splice(i,1);draw();}},false,'行 '+(i+1)+' を削除'));
        rowHeader.append(ops);tr.append(rowHeader);
        r.forEach((c,j)=>{
          const td=labEl('td'),input=labEl('textarea');input.rows=2;input.value=c;input.setAttribute('aria-label','行 '+(i+1)+'・列 '+(j+1));input.oninput=()=>{t.rows[i][j]=input.value;};td.append(input);tr.append(td);
        });
        body.append(tr);
      });
      table.append(head,body);scroll.append(table);
      box.append(title,controls,scroll,labEl('small',t.headers.length+'列 × '+t.rows.length+'行（列名も編集できます）'));list.append(box);
    });
  }
  root.append(toolbar,pasteBox,list,status);draw();
  return {root,getTables:()=>normalizeMemoTables(tables),reset:(value=[])=>{tables=normalizeMemoTables(value);paste.value='';pasteBox.hidden=true;status.textContent='';draw();}};
}
