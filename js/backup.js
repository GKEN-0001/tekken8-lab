// メモとGIFを一つのバイナリバックアップに保存する（Base64変換不要）。
// 既存の保存キー・IndexedDBのIDを維持する。
const LAB_BACKUP_KEYS = [STORAGE_KEY, CATEGORY_STORAGE_KEY, PUNISHMENT_STORAGE_KEY, LAB_RECORDS_KEY, LAB_DIRECTORY_KEY, BATTLE_SETTINGS_KEY, MEMO_TABLES_KEY];
function createBackupPanel() {
  const panel = document.createElement('section');
  panel.className = 'gif-storage-panel lab-backup';
  const title = document.createElement('h3'); title.textContent = 'バックアップ・復元';
  const description = document.createElement('p'); description.textContent = '保存済みメモと添付をまとめてファイルに保存できます。PC・iPhone間は自動同期されません。復元するとメモはバックアップ時点の内容に置き換わります。';
  const save = document.createElement('button'); save.type='button'; save.textContent='バックアップを保存';
  const restore = document.createElement('input'); restore.type='file'; restore.accept='.t8lab';
  const label = document.createElement('label'); label.textContent='バックアップから復元'; label.append(restore);
  const status = document.createElement('p'); status.setAttribute('role','status');
  const busy = value => { save.disabled=value; restore.disabled=value; };
  save.onclick = async () => {
    busy(true); status.textContent='バックアップ作成中…';
    try {
      const records = await getAllGifFiles();
      const notes = Object.fromEntries(LAB_BACKUP_KEYS.map(key=>[key,JSON.parse(localStorage.getItem(key)||'{}')]));
      const manifest = {version:2,notes,gifs:records.map(({id,file,fileName,createdAt})=>({id,fileName,createdAt,type:file.type,size:file.size}))};
      const header = new TextEncoder().encode(JSON.stringify(manifest));
      const prefix = new ArrayBuffer(4); new DataView(prefix).setUint32(0,header.length);
      const blob = new Blob([prefix,header,...records.map(r=>r.file)],{type:'application/octet-stream'});
      const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`tekken8-lab-${new Date().toISOString().slice(0,10)}.t8lab`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),60000);
      status.textContent='バックアップを作成しました。ダウンロード先を確認してください。';
    } catch(e) { console.error(e); status.textContent='バックアップ失敗：'+e.message; } finally {busy(false);}
  };
  restore.onchange = async () => {
    const file=restore.files[0]; if(!file)return;
    busy(true);
    try {
      if(file.size<4)throw Error('不正なファイルです');
      const length=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0);
      if(length>20*1024*1024 || length>file.size-4)throw Error('不正なヘッダーです');
      const m=JSON.parse(await file.slice(4,4+length).text());
      if(![1,2].includes(m.version) || !Array.isArray(m.gifs) || !m.notes)throw Error('非対応の形式です');
      if(m.version===1) m.notes[LAB_RECORDS_KEY]={};
      if(!m.notes[LAB_DIRECTORY_KEY]) m.notes[LAB_DIRECTORY_KEY]={};
      // v2.2以前のバックアップでも復元できるようにする。
      if(!m.notes[BATTLE_SETTINGS_KEY]) m.notes[BATTLE_SETTINGS_KEY]={};
      if(!m.notes[MEMO_TABLES_KEY]) m.notes[MEMO_TABLES_KEY]={};
      for(const key of LAB_BACKUP_KEYS) if(!m.notes[key] || typeof m.notes[key]!=='object' || Array.isArray(m.notes[key]))throw Error('メモ形式が不正です');
      let offset=4+length; const ids=new Set(); const records=[];
      for(const g of m.gifs){
        if(typeof g.id!=='string'||!g.id||ids.has(g.id)||!Number.isSafeInteger(g.size)||g.size<0||g.size>300*1024*1024||offset+g.size>file.size)throw Error('GIF情報が不正です');
        ids.add(g.id); records.push({...g,file:new File([file.slice(offset,offset+g.size)],g.fileName||'image.gif',{type:g.type||'image/gif'})}); offset+=g.size;
      }
      if(offset!==file.size)throw Error('ファイルサイズが一致しません');
      for(const list of Object.values(m.notes[PUNISHMENT_STORAGE_KEY])) {if(!Array.isArray(list))throw Error('技データが不正です'); for(const item of list)if(!item||typeof item.id!=='string'||(item.gifId&&!ids.has(item.gifId)))throw Error('技データまたはGIF参照が不正です');}
      for(const list of Object.values(m.notes[LAB_RECORDS_KEY])) {if(!Array.isArray(list))throw Error('記録形式が不正です');for(const r of list)if(!r||typeof r.id!=='string'||typeof r.title!=='string'||typeof r.updated!=='string'||!Array.isArray(r.media)||r.media.some(id=>!ids.has(id)))throw Error('記録または添付参照が不正です');}
      if(!confirm('現在のメモをバックアップの内容に置き換えます。先に現在のバックアップを保存しましたか？'))return;
      // GIFは先に保存。既存のGIFを消さないため、失敗しても元データを残す。
      const db=await openGifDatabase();
      try {await new Promise((resolve,reject)=>{const tx=db.transaction(GIF_STORE_NAME,'readwrite');const store=tx.objectStore(GIF_STORE_NAME);for(const r of records)store.put(r);tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('GIF復元失敗'));});}finally{db.close();}
      const old=LAB_BACKUP_KEYS.map(key=>localStorage.getItem(key));
      try{for(const key of LAB_BACKUP_KEYS)localStorage.setItem(key,JSON.stringify(m.notes[key]));}catch(e){LAB_BACKUP_KEYS.forEach((key,i)=>{if(old[i]===null)localStorage.removeItem(key);else localStorage.setItem(key,old[i]);});throw e;}
      alert('復元しました。画面を再読み込みします。'); location.reload();
    }catch(e){console.error(e);status.textContent='復元失敗：'+e.message;}finally{busy(false);restore.value='';}
  };
  panel.append(title,description,save,label,status);return panel;
}
