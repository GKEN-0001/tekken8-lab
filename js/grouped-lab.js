// 既存記録は移行せず、表示時にグループ化する。添付IDも変更しない。
const LAB_DIRECTORY_KEY='tekken8-lab-player-directory-v22';
function labDirectory(){try{return JSON.parse(localStorage.getItem(LAB_DIRECTORY_KEY)||'{}')}catch{return {}}}
function saveLabDirectory(d){localStorage.setItem(LAB_DIRECTORY_KEY,JSON.stringify(d));}
// 既存のメモ・添付・表・★設定はそのままに、未設定の相手キャラだけを変更する。
// 明示的に移動を確定した場合のみ、選択タブ・対象プレイヤーの記録を更新する。
function moveUnassignedPlayerRecords(tab,player,opponent) {
 if(!['players','reviews'].includes(tab)||!player||!opponent||opponent==='共通')return 0;
 const all=labRecords();let count=0;
 all[tab]=(all[tab]||[]).map(r=>{
   if((r.title||'')!==player||r.opponent)return r;
   count++;return {...r,opponent};
 });
 if(count)localStorage.setItem(LAB_RECORDS_KEY,JSON.stringify(all));
 return count;
}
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
     onOpponent:n=>{opponent=n;mode='normal';draw();},
     onBack:()=>{opponent=null;mode='battle';draw();},
     onPlayers:()=>{player=null;opponent=null;mode='battle';draw();}
   });return;
 }
 if(!isNotes&&player===null){heading('プレイヤー一覧');shell.append(labButton('＋ プレイヤー登録',()=>{const n=prompt('プレイヤー名')?.trim();if(!n)return;const d=labDirectory();if(!Object.hasOwn(d,n))Object.defineProperty(d,n,{value:{chars:[],favorite:false},enumerable:true,writable:true,configurable:true});saveLabDirectory(d);player=n;draw();}));const d=labDirectory();const names=unique([...Object.keys(d),...playerRecords().map(nameOf)]).sort((a,b)=>Number(!!d[b]?.favorite)-Number(!!d[a]?.favorite)||a.localeCompare(b,'ja'));tiles(names.map(n=>({key:n,label:(d[n]?.favorite?'★ ':'')+(n||'未分類'),detail:`${records().filter(r=>nameOf(r)===n).length}件`})),n=>{player=n;draw();});return;}
 if(!isNotes){back('プレイヤー一覧',()=>{player=null;opponent=null;draw();});heading(player||'未分類');if(player){shell.append(labButton(labDirectory()[player]?.favorite?'★ お気に入り解除':'☆ お気に入り登録',()=>{const d=labDirectory();d[player]={...(d[player]||{chars:[]}),favorite:!d[player]?.favorite};saveLabDirectory(d);draw();}),labButton('名前を変更',()=>{const n=prompt('新しい名前',player)?.trim();if(!n||n===player)return;if(Object.hasOwn(labDirectory(),n)||playerRecords().some(r=>nameOf(r)===n)){alert('同じ名前が登録されています');return;}const all=labRecords();for(const t of ['players','reviews'])for(const r of all[t]||[])if(nameOf(r)===player)r.title=n;localStorage.setItem(LAB_RECORDS_KEY,JSON.stringify(all));const d=labDirectory();d[n]=d[player]||{chars:[]};delete d[player];saveLabDirectory(d);player=n;draw();}));}}
 if(opponent===null){
   heading(isNotes?'相手キャラクター一覧':'使用キャラクター');
   const source=isNotes?records():playerRecords().filter(r=>nameOf(r)===player);
   const currentRecords=isNotes?records():records().filter(r=>nameOf(r)===player);
   const registered=isNotes?chars.opponentCharacters:(labDirectory()[player]?.chars||[]);
   const names=unique(['',...source.map(charOf),...registered]).sort((a,b)=>Number(b==='')-Number(a==='')||currentRecords.filter(r=>charOf(r)===b).length-currentRecords.filter(r=>charOf(r)===a).length);
   if(!isNotes&&player){
     const pick=createCharacterSelect('使用キャラ追加',chars.opponentCharacters,'group-add-opponent','',false,{emptyLabel:'＋ 使用キャラを追加'});
     pick.querySelector('select').onchange=e=>{
       const n=e.target.value;if(!n)return;
       try{
         const d=labDirectory();d[player]={...(d[player]||{}),chars:unique([...(d[player]?.chars||[]),n])};
         saveLabDirectory(d);draw();
       }catch(err){alert('キャラの追加に失敗しました：'+err.message);}
     };shell.append(pick);
     const unassigned=currentRecords.filter(r=>!r.opponent).length;
     // キャラの追加と、既存のメモの分類は別の操作。共通メモを勝手に移動しない。
     if(unassigned){
       const move=labEl('section',undefined,'group-reassign');
       move.append(labEl('strong','相手キャラ未設定のメモ：'+unassigned+'件'),
         labEl('p','キャラを追加しても既存メモは共通のままです。全件が同じキャラのメモなら、ここで一括移動できます。'));
       const picker=createCharacterSelect('未設定メモの移動先',chars.opponentCharacters,'group-move-opponent','',false,{emptyLabel:'移動先キャラを選択'});
       const select=picker.querySelector('select');
       const apply=labButton('未設定の'+unassigned+'件を移動',()=>{
         const n=select.value;if(!n)return;
         const count=records().filter(r=>nameOf(r)===player&&!r.opponent).length;
         if(!count)return;
         if(!confirm('「'+player+'」の'+(tab==='reviews'?'振り返り':'プレイヤー対策')+'にある相手キャラ未設定の'+count+'件を「'+n+'」へ移動しますか？ 共通のまま残すメモがある場合はキャンセルし、個別編集してください。'))return;
         try{
           moveUnassignedPlayerRecords(tab,player,n);
           opponent=n;mode='normal';draw();
         }catch(err){alert('メモの移動に失敗しました：'+err.message);}
       });
       apply.disabled=true;select.onchange=()=>{apply.disabled=!select.value;};
       move.append(picker,apply);shell.append(move);
     }
   }
   tiles(names.map(n=>({key:n,label:n||(isNotes?'全キャラ共通':'プレイヤー共通・未分類'),detail:currentRecords.filter(r=>charOf(r)===n).length+'件'})),n=>{opponent=n;draw();});return;
 }
 back('キャラクター一覧',()=>{opponent=null;draw();});heading(opponent||(isNotes?'全キャラ共通':'プレイヤー共通・未分類'));
 const base=r=>(isNotes||nameOf(r)===player)&&charOf(r)===opponent;
 const own=unique(['', '共通',...(charPrefs().own||chars.myCharacters),...records().filter(base).map(r=>r.my||'')]);const filter=labEl('select');for(const n of own){const o=labEl('option',n||'すべて');o.value=n;filter.append(o);}filter.value=my;const label=labEl('label','自分の使用キャラ');label.append(filter);shell.append(label);filter.onchange=()=>{my=filter.value;draw();};
 shell.append(createLabRecordsPanel(tab,chars,{player:isNotes?undefined:player,my,opponent,onSaved:(r,previous)=>{if(r.opponent!==opponent&&r.opponent!==previous?.opponent){opponent=r.opponent||'';draw();}},match:r=>base(r)&&(!my||r.my===my||r.my==='共通'||!r.my)}));
 }
 draw();
}
