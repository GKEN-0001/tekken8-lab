// 既存記録は移行せず、表示時にグループ化する。添付IDも変更しない。
const LAB_DIRECTORY_KEY='tekken8-lab-player-directory-v22';
function labDirectory(){try{return JSON.parse(localStorage.getItem(LAB_DIRECTORY_KEY)||'{}')}catch{return {}}}
function saveLabDirectory(d){localStorage.setItem(LAB_DIRECTORY_KEY,JSON.stringify(d));}
function renderGroupedLab(tab,root,chars){
 const isNotes=tab==='notes';let player=null,opponent=null,my=tab==='players'?(charPrefs().battleMy??charPrefs().my??''):'',mode='battle';
 const nameOf=r=>r.title||'';const charOf=r=>r.opponent||'';
 const records=()=>labRecords()[tab]||[];
 const playerRecords=()=>[...(labRecords().players||[]),...(labRecords().reviews||[])];
 const unique=a=>[...new Set(a)];
 function draw(){root.replaceChildren();const shell=labEl('section',undefined,'lab-records grouped-lab');root.append(shell);
 const back=(label,fn)=>shell.append(labButton('‹ '+label,fn));
 const heading=t=>shell.append(labEl('h3',t));
 function tiles(items,select){const search=labEl('input');search.type='search';search.placeholder='名前で検索';const grid=labEl('div',undefined,'group-grid');shell.append(search,grid);function update(){grid.replaceChildren();for(const x of items.filter(x=>x.label.toLowerCase().includes(search.value.toLowerCase()))){const b=labButton('',()=>select(x.key));b.className='group-tile';b.append(labEl('strong',x.label),labEl('small',x.detail||''));grid.append(b);if(x.extra)grid.append(x.extra);}}search.oninput=update;update();}
 // プレイヤーとキャラの選択が済んだら、対戦モードへ直接入る。
 if(tab==='players'&&player!==null&&opponent!==null){
   renderBattleDetail(shell,chars,{player,opponent,my,mode,
     onMy:n=>{my=n;try{charSet('battleMy',n)}catch{}draw();},
     onMode:n=>{mode=n;draw();},
     onBack:()=>{opponent=null;mode='battle';draw();},
     onPlayers:()=>{player=null;opponent=null;mode='battle';draw();}
   });return;
 }
 if(!isNotes&&player===null){heading('プレイヤー一覧');shell.append(labButton('＋ プレイヤー登録',()=>{const n=prompt('プレイヤー名')?.trim();if(!n)return;const d=labDirectory();if(!Object.hasOwn(d,n))Object.defineProperty(d,n,{value:{chars:[],favorite:false},enumerable:true,writable:true,configurable:true});saveLabDirectory(d);player=n;draw();}));const d=labDirectory();const names=unique([...Object.keys(d),...playerRecords().map(nameOf)]).sort((a,b)=>Number(!!d[b]?.favorite)-Number(!!d[a]?.favorite)||a.localeCompare(b,'ja'));tiles(names.map(n=>({key:n,label:(d[n]?.favorite?'★ ':'')+(n||'未分類'),detail:`${records().filter(r=>nameOf(r)===n).length}件`})),n=>{player=n;draw();});return;}
 if(!isNotes){back('プレイヤー一覧',()=>{player=null;opponent=null;draw();});heading(player||'未分類');if(player){shell.append(labButton(labDirectory()[player]?.favorite?'★ お気に入り解除':'☆ お気に入り登録',()=>{const d=labDirectory();d[player]={...(d[player]||{chars:[]}),favorite:!d[player]?.favorite};saveLabDirectory(d);draw();}),labButton('名前を変更',()=>{const n=prompt('新しい名前',player)?.trim();if(!n||n===player)return;if(Object.hasOwn(labDirectory(),n)||playerRecords().some(r=>nameOf(r)===n)){alert('同じ名前が登録されています');return;}const all=labRecords();for(const t of ['players','reviews'])for(const r of all[t]||[])if(nameOf(r)===player)r.title=n;localStorage.setItem(LAB_RECORDS_KEY,JSON.stringify(all));const d=labDirectory();d[n]=d[player]||{chars:[]};delete d[player];saveLabDirectory(d);player=n;draw();}));}}
 if(opponent===null){heading(isNotes?'相手キャラクター一覧':'使用キャラクター');const source=isNotes?records():playerRecords().filter(r=>nameOf(r)===player);const registered=isNotes?chars.opponentCharacters:(labDirectory()[player]?.chars||[]);const names=unique(['',...source.map(charOf),...registered]).sort((a,b)=>Number(b==='')-Number(a==='')||source.filter(r=>charOf(r)===b).length-source.filter(r=>charOf(r)===a).length);if(!isNotes&&player){const pick=createCharacterSelect('使用キャラ追加',chars.opponentCharacters,'group-add-opponent','',false);pick.querySelector('select').onchange=e=>{const n=e.target.value;if(!n)return;const d=labDirectory();d[player]={...(d[player]||{}),chars:unique([...(d[player]?.chars||[]),n])};saveLabDirectory(d);draw();};shell.append(pick);}tiles(names.map(n=>({key:n,label:n||(isNotes?'全キャラ共通':'プレイヤー共通・未分類'),detail:`${source.filter(r=>charOf(r)===n).length}件`})),n=>{opponent=n;draw();});return;}
 back('キャラクター一覧',()=>{opponent=null;draw();});heading(opponent||(isNotes?'全キャラ共通':'プレイヤー共通・未分類'));
 const base=r=>(isNotes||nameOf(r)===player)&&charOf(r)===opponent;
 const own=unique(['', '共通',...(charPrefs().own||chars.myCharacters),...records().filter(base).map(r=>r.my||'')]);const filter=labEl('select');for(const n of own){const o=labEl('option',n||'すべて');o.value=n;filter.append(o);}filter.value=my;const label=labEl('label','自分の使用キャラ');label.append(filter);shell.append(label);filter.onchange=()=>{my=filter.value;draw();};
 shell.append(createLabRecordsPanel(tab,chars,{player:isNotes?undefined:player,my,opponent,lockedOpponent:true,match:r=>base(r)&&(!my||r.my===my||r.my==='共通'||!r.my)}));
 }
 draw();
}
