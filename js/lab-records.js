// 全タブ共通の記録管理。既存メモとは別キーで保存する。
const LAB_RECORDS_KEY = 'tekken8-lab-records-v1';
const LAB_FIELDS = {
 players: [['title','プレイヤー名'],['habit','相手の癖','area'],['note','対策方法','area']],
 notes: [['title','タイトル'],['note','対策内容','area']],
 training: [['title','練習課題'],['priority','優先度',['普通','高','低']],['state','進捗',['未着手','練習中','完了']],['note','練習方法・メモ','area']],
 reviews: [['title','対戦相手・タイトル'],['date','対戦日','date'],['result','結果',['未記録','勝利','敗北','引き分け']],['wins','勝利数','number'],['losses','敗北数','number'],['note','反省点','area'],['next','次回意識すること','area']],
 characters: [['title','技・状況のタイトル'],['note','対策内容','area']]
};
function labRecords(){return JSON.parse(localStorage.getItem(LAB_RECORDS_KEY)||'{}');}
function labUsedMedia(){return Object.values(labRecords()).flat().flatMap(r=>r.media||[]);}
function labEl(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function labButton(text,fn){const b=labEl('button',text);b.type='button';b.onclick=fn;return b;}
// 同じIndexedDBに画像・動画も保存する。既存GIF用の保存形式を維持。
async function labSaveMedia(file){
 if(!/^(image\/(gif|png|jpeg|webp|avif|bmp)|video\/(mp4|webm|quicktime|ogg))$/.test(file.type)||file.size>(file.type==='image/gif'?300:100)*1024*1024||!file.size)throw Error('対応画像・動画（GIF 300MB・その他100MB以下）を選択してください。');
 const id=crypto.randomUUID(),db=await openGifDatabase();
 try{await new Promise((resolve,reject)=>{const tx=db.transaction(GIF_STORE_NAME,'readwrite');tx.objectStore(GIF_STORE_NAME).put({id,file,fileName:file.name,createdAt:new Date().toISOString()});tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('保存失敗'));});return id;}finally{db.close();}
}
function createLabRecordsPanel(tab,chars,fixed){
 const root=labEl('section',undefined,'lab-records');const fields=LAB_FIELDS[tab];
 const title=labEl('h3',fixed?.heading||(tab==='characters'?'画像・動画付きキャラ対策メモ':'記録管理'));
 const search=labEl('input');search.placeholder='キーワード検索';search.type='search';
 const list=labEl('div',undefined,'lab-record-list'), editor=labEl('div'), status=labEl('p');status.setAttribute('role','status');
 let editing=false, urls=[];const panelId='record-'+crypto.randomUUID();
 const scope=r=>fixed?.match?fixed.match(r):!fixed||((!fixed.my||r.my===fixed.my||r.my==='共通'||!r.my)&&(!fixed.opponent||r.opponent===fixed.opponent||!r.opponent));
 function rows(){return (labRecords()[tab]||[]).filter(scope);}
 function revoke(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[];}
 function persist(records){const all=labRecords();all[tab]=records;localStorage.setItem(LAB_RECORDS_KEY,JSON.stringify(all));}
 function refresh(){revoke();list.replaceChildren();const q=search.value.toLowerCase().trim();const data=rows().filter(r=>(Object.values(r).filter(v=>typeof v==='string').join(' ')+' '+memoTableText(r.tables)).toLowerCase().includes(q)).sort((a,b)=>(tab==='reviews'?(b.date||'').localeCompare(a.date||''):0)||(b.updated||'').localeCompare(a.updated||''));
 const summary=tab==='training'?`全${rows().length}件 / 完了 ${rows().filter(r=>r.state==='完了').length}件`:tab==='reviews'?`全${rows().length}件 / 勝利 ${rows().filter(r=>r.result==='勝利').length} / 敗北 ${rows().filter(r=>r.result==='敗北').length}`:`${data.length}件`;
 list.append(labEl('p',summary));if(!data.length)list.append(labEl('p','該当する記録はありません。'));
 for(const r of data){const card=labEl('article',undefined,'lab-record-card');card.append(labEl('h4',r.title),labEl('p',`${r.my||'指定なし'} × ${r.opponent||'指定なし'}`,'lab-muted'));
 for(const [key,label] of fields.slice(1)){if(r[key])card.append(labEl('strong',label),labEl('p',r[key]));}
 card.append(renderMemoTables(r.tables));
 const media=labEl('div',undefined,'lab-media');card.append(media);for(const id of r.media||[]){const b=labButton('添付を表示',async()=>{b.disabled=true;try{const rec=await getGifFile(id);if(!rec?.file)throw Error('添付が見つかりません');if(!card.isConnected)return;const url=URL.createObjectURL(rec.file);urls.push(url);const e=labEl(rec.file.type.startsWith('video/')?'video':'img');e.src=url;if(e.tagName==='VIDEO'){e.controls=true;e.playsInline=true;}else e.alt=rec.fileName||'添付画像';b.replaceWith(e);}catch(e){b.textContent=e.message;}});media.append(b);}
 const actions=labEl('div',undefined,'lab-actions');actions.append(labButton('編集',()=>openEditor(r)),labButton('削除',()=>{if(editing)return;if(confirm('この記録を削除しますか？')){try{persist((labRecords()[tab]||[]).filter(x=>x.id!==r.id));refresh();}catch(e){status.textContent=e.message;}}}));if(tab==='reviews')actions.append(labButton('プレイヤー対策へ転記',()=>{if(!confirm('この振り返りをプレイヤー対策にコピーしますか？'))return;const all=labRecords();(all.players??=[]).push({id:crypto.randomUUID(),title:r.title,my:r.my,opponent:r.opponent,habit:r.note||'',note:r.next||'',media:[...(r.media||[])],tables:normalizeMemoTables(r.tables),updated:new Date().toISOString()});localStorage.setItem(LAB_RECORDS_KEY,JSON.stringify(all));status.textContent='転記しました。';}));card.append(actions);list.append(card);}
 }
 function openEditor(record){if(editing){editor.scrollIntoView({block:'start',behavior:'smooth'});return;}editing=true;editor.replaceChildren();const form=labEl('form',undefined,'lab-record-form');const inputs={};const existing=new Set(record?.media||[]);
 function field(key,label,type){const wrap=labEl('label',label);let input;if(Array.isArray(type)){input=labEl('select');for(const value of type){const o=labEl('option',value||'指定なし');o.value=value;input.append(o);}}else{input=labEl(type==='area'?'textarea':'input');if(type!=='area')input.type=type||'text';if(type==='number'){input.min='0';input.step='1';}}input.value=record?.[key]??(key==='title'&&fixed?.player!==undefined?fixed.player:(key==='date'?new Date().toLocaleDateString('sv-SE'):Array.isArray(type)?type[0]:''));if(key==='title'){input.required=true;if(fixed?.player)input.readOnly=true;}inputs[key]=input;wrap.append(input);form.append(wrap);}
 for(const [key,label,values] of [['my','自分のキャラ',chars.opponentCharacters],['opponent','相手キャラ（指定なし＝共通）',chars.opponentCharacters]]){const id=panelId+'-'+key;const initial=record?.[key]??fixed?.[key]??'';const picker=createCharacterSelect(label,[...new Set([...values,initial])],id,initial,false);inputs[key]=picker.querySelector('select');// 既存の相手キャラも、新規登録時の初期キャラも変更できる。
form.append(picker);}

 fields.forEach(f=>field(...f));const tableEditor=createMemoTableEditor(record?.tables);form.append(tableEditor.root);for(const id of existing){const b=labButton('既存添付を外す',()=>{existing.delete(id);b.remove();});form.append(b);}
 const upload=labEl('input');upload.type='file';upload.multiple=true;upload.accept='image/gif,image/png,image/jpeg,image/webp,image/avif,image/bmp,video/mp4,video/webm,video/quicktime,video/ogg';const label=labEl('label','画像・GIF・動画（GIF 300MB・その他100MBまで）');label.append(upload);form.append(label);
 const save=labEl('button','保存');save.type='submit';const cancel=labButton('キャンセル',()=>{editing=false;editor.replaceChildren();});form.append(save,cancel);editor.append(form);editor.scrollIntoView({block:'start',behavior:'smooth'});
 form.onsubmit=async e=>{e.preventDefault();if(!inputs.title.value.trim())return;save.disabled=cancel.disabled=upload.disabled=true;status.textContent='保存中…';try{const media=[...existing];for(const file of upload.files)media.push(await labSaveMedia(file));const values=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()]));const r={...record,...values,id:record?.id||crypto.randomUUID(),media,tables:tableEditor.getTables(),updated:new Date().toISOString()};persist([...(labRecords()[tab]||[]).filter(x=>x.id!==r.id),r]);editing=false;editor.replaceChildren();status.textContent='保存しました。';refresh();fixed?.onSaved?.(r,record);}catch(e){status.textContent='保存失敗：'+e.message;}finally{save.disabled=cancel.disabled=upload.disabled=false;}};
 }
 root.append(title,labButton('＋ 新規登録',()=>openEditor()),search,editor,status,list);search.oninput=refresh;refresh();return root;
}
async function renderLabTab(tab,container){try{const chars=await loadCharacters();if(!container.isConnected)return;if(['players','notes','reviews'].includes(tab)){renderGroupedLab(tab,container,chars);return;}const my=createCharacterSelect('自分のキャラ',chars.opponentCharacters,'filter-my');const opp=createCharacterSelect('相手キャラ',chars.opponentCharacters,'filter-opponent');const area=labEl('div');const refresh=()=>area.replaceChildren(createLabRecordsPanel(tab,chars,{my:my.querySelector('select').value,opponent:opp.querySelector('select').value}));my.querySelector('select').onchange=refresh;opp.querySelector('select').onchange=refresh;container.append(my,opp,area);refresh();}catch(e){container.textContent='読み込み失敗：'+e.message;}}
