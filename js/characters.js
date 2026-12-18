
/**
 * ========================================
 * TEKKEN 8 LAB
 * ファイル名：characters.js
 * 役割：キャラクター選択機能
 * ========================================
 */

// ----------------------------------------
// ① キャラクターデータを読み込む
// ----------------------------------------

async function loadCharacters() {
  // JSONファイルからキャラ一覧を取得する
  const response = await fetch("./data/characters.json");

  // 読み込みに失敗した場合はエラーを出す
  if (!response.ok) {
    throw new Error("キャラクターデータの読み込みに失敗しました");
  }

  // JSON形式のデータをJavaScriptで使える形に変換
  return await response.json();
}

// ----------------------------------------
// ② キャラクター選択欄を作成する
// ----------------------------------------

// 共通のキャラ選択UI。既存のキャラ名と保存キーは変更しない。
const charPrefsKey='t8lab-character-prefs-v21';
function charPrefs(){try{return JSON.parse(localStorage.getItem(charPrefsKey)||'{}')}catch{return {}}}
function charSet(k,v){localStorage.setItem(charPrefsKey,JSON.stringify({...charPrefs(),[k]:v}));}
function createCharacterSelect(labelText, characters, id, initial, remember=true, config={}) {
 const own=id.includes('my'); const container=document.createElement('div');container.className='character-select';
 const label=document.createElement('label');label.textContent=labelText;
 const select=document.createElement('select');select.id=id;select.hidden=true;
 const button=document.createElement('button');button.type='button';
 const panel=document.createElement('div');panel.hidden=true;panel.className='char-panel';
 const search=document.createElement('input');search.type='search';search.placeholder='キャラ名検索';
 const grid=document.createElement('div');grid.className='char-grid';
 const all=[...new Set(['',...(own?['共通']:[]),...characters])];
 let choices=all;
 function options(){select.replaceChildren();for(const name of all){const o=document.createElement('option');o.value=name;o.textContent=name||'指定なし';select.append(o);}}
 options();select.value=initial??(remember?charPrefs()[own?'my':'opponent']||'':'');
 function sync(){button.textContent=select.value?select.value+'　変更':(config.emptyLabel||'指定なし　変更');button.setAttribute('aria-expanded',String(!panel.hidden));}
 function draw(){grid.replaceChildren();const fav=charPrefs().favorites||[];const recent=charPrefs().recent||[];const rank=n=>recent.includes(n)?recent.indexOf(n):999;const ordered=[...choices].sort((a,b)=>Number(fav.includes(b))-Number(fav.includes(a))||rank(a)-rank(b));for(const name of ordered.filter(n=>n.includes(search.value.trim()))){const tile=document.createElement('div');tile.className='char-tile';const pick=document.createElement('button');pick.type='button';pick.textContent=name||'指定なし';pick.className='char-pick';pick.classList.toggle('chosen',name===select.value);pick.onclick=()=>{select.value=name;if(remember){charSet(own?'my':'opponent',name);if(name)charSet('recent',[name,...recent.filter(x=>x!==name)].slice(0,8));}sync();panel.hidden=true;sync();select.dispatchEvent(new Event('change'));};tile.append(pick);if(name&&name!=='共通'){const star=document.createElement('button');star.type='button';star.textContent=fav.includes(name)?'★':'☆';star.setAttribute('aria-label',name+' お気に入り');star.onclick=()=>{charSet('favorites',fav.includes(name)?fav.filter(x=>x!==name):[...fav,name]);draw();};tile.append(star);}grid.append(tile);}}
 if(own&&remember){const manage=document.createElement('button');manage.type='button';manage.textContent='使用キャラ管理';const management=document.createElement('div');management.hidden=true;management.className='char-management';manage.onclick=()=>{management.hidden=!management.hidden;};for(const name of characters.filter(n=>n!=='共通')){const l=document.createElement('label');const cb=document.createElement('input');cb.type='checkbox';cb.checked=(charPrefs().own||['リディア','麗奈']).includes(name);cb.onchange=()=>{const old=charPrefs().own||['リディア','麗奈'];charSet('own',cb.checked?[...new Set([...old,name])]:old.filter(x=>x!==name));choices=all.filter(n=>!n||n==='共通'||(charPrefs().own||[]).includes(n)||n===select.value);draw();};l.append(cb,document.createTextNode(name));management.append(l);}choices=all.filter(n=>!n||n==='共通'||(charPrefs().own||['リディア','麗奈']).includes(n)||n===select.value);panel.append(manage,management);}
 panel.append(search,grid);button.onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)draw();sync();};search.oninput=draw;sync();container.append(label,select,button,panel);return container;
}

// ----------------------------------------
// ③ キャラ対策画面に選択欄を表示する
// ----------------------------------------

async function renderCharacterSelectors(container) {
  try {
    // キャラクターデータを取得
    const data = await loadCharacters();

    // 自分の使用キャラ選択欄
    const myCharacterSelect = createCharacterSelect(
      "自分の使用キャラ",
      data.opponentCharacters,
      "my-character"
    );

    // 相手キャラ選択欄
    const opponentCharacterSelect = createCharacterSelect(
      "相手キャラ",
      data.opponentCharacters,
      "opponent-character"
    );


    // ----------------------------------------
    // ④ 対戦カードの表示領域を作成
    // ----------------------------------------

    // キャラクター選択欄の下に表示する場所
    const matchupArea = document.createElement("div");
    matchupArea.className = "matchup-area";

    // 選択欄と対戦カードの表示領域を追加
    container.append(
      myCharacterSelect,
      opponentCharacterSelect,
      matchupArea
    );

    // ----------------------------------------
    // ⑤ キャラクター変更時の処理
    // ----------------------------------------

    function updateMatchup() {

      // 選択中の自分のキャラクターを取得
      const myCharacter =
        document.getElementById("my-character").value;

      // 選択中の相手キャラクターを取得
      const opponentCharacter =
        document.getElementById("opponent-character").value;

      // 以前の対戦カードを削除
      matchupArea.innerHTML = "";

      // 両方のキャラクターが選択されていなければ終了
      if (!myCharacter || !opponentCharacter) {
        return;
      }


      // ----------------------------------------
      // 対戦カードを表示する
      // ----------------------------------------

      // 選択したキャラの組み合わせで対戦カードを作成
      const card = createMatchupCard(
        myCharacter,
        opponentCharacter
      );

      // ----------------------------------------
      // 対策メモの入力画面を表示する
      // ----------------------------------------

      // STEP 77で作成した関数を呼び出す
      // キャラの組み合わせに対応する保存済みメモも読み込む
      const memo = createMatchupMemo(
        myCharacter,
        opponentCharacter
      );


      // 対戦カードと既存の自由メモを表示する
      // 自由メモの機能はそのまま残す
      matchupArea.append(card, memo);
      if(myCharacter!=='共通') {const common=document.createElement('details');common.open=false;const summary=document.createElement('summary');summary.textContent='共通対策';common.append(summary,createMatchupMemo('共通',opponentCharacter),createCategoryMemoArea('共通',opponentCharacter),createPunishmentList('共通',opponentCharacter));matchupArea.append(common);}

      // 項目別メモの入力画面を作成する
      // 確定反撃・横移動・立ち回りの3項目を表示
      const categoryArea = createCategoryMemoArea(
        myCharacter,
        opponentCharacter
      );

      // 作成した項目別メモを対戦カードの下に追加
      matchupArea.appendChild(categoryArea);

      // ========================================
      // 確定反撃の登録フォームを表示する
      // ========================================

      // 選択中の自分のキャラと相手キャラに対応した
      // 確定反撃の登録フォームを作成する
      const punishmentForm = createPunishmentForm(
        myCharacter,
        opponentCharacter
      );

      // 作成したフォームをキャラ対策画面に追加する
      matchupArea.appendChild(punishmentForm);

      // ========================================
      // 登録済みの確定反撃リストを表示する
      // ========================================

      // 選択中のキャラクターの組み合わせに対応する
      // 登録済みの確定反撃データをカード形式で表示する
      const punishmentList = createPunishmentList(
        myCharacter,
        opponentCharacter
      );

      // 登録フォームの下に確定反撃リストを追加する
      matchupArea.appendChild(punishmentList);
      matchupArea.appendChild(createLabRecordsPanel("characters", {myCharacters:[myCharacter],opponentCharacters:[opponentCharacter]}, {my:myCharacter,opponent:opponentCharacter}));

      // ----------------------------------------
      // 新しい技を登録したら一覧を更新する
      // ----------------------------------------

      // 登録フォームから送信されるイベントを受け取り、
      // 確定反撃リストに更新を通知する
      punishmentForm.addEventListener(
        "punishment-updated",
        () => {
          punishmentList.dispatchEvent(
            new CustomEvent("punishment-updated")
          );
        }
      );

    　// ========================================
      // GIFストレージ管理パネルを表示する
      // ========================================

      // GIFの保存件数・容量を表示するパネルを作成
      const gifStoragePanel = createGifStoragePanel();

      // 対策画面の一番下にパネルを追加する
    　matchupArea.appendChild(gifStoragePanel);

    }

    // ----------------------------------------
    // ⑥ 選択欄が変更されたら対戦カードを更新
    // ----------------------------------------

    // 自分のキャラを変更した場合
    document.getElementById("my-character")
      .addEventListener("change", updateMatchup);

    // 相手キャラを変更した場合
    document.getElementById("opponent-character")
      .addEventListener("change", updateMatchup);
    updateMatchup();

  } catch (error) {
    // 読み込みエラーを画面に表示
    const message = document.createElement("p");
    message.textContent = error.message;
    container.appendChild(message);

    // 開発者向けにエラーの詳細を表示
    console.error(error);
  }
}

/**
 * ========================================
 * ④ 対戦カードを表示する機能
 * ========================================
 */

// 自分のキャラと相手キャラを受け取り、
// 「リディア VS 麗奈」のような対戦カードを作成
function createMatchupCard(myCharacter, opponentCharacter) {

  // 対戦カード全体の要素を作成
  const card = document.createElement("div");
  card.className = "matchup-card";

  // カード上部のラベル
  const label = document.createElement("p");
  label.className = "matchup-label";
  label.textContent = "MATCHUP";

  // 対戦するキャラクター名を表示
  const title = document.createElement("h3");
  title.textContent = `${myCharacter} VS ${opponentCharacter}`;

  // 説明文を表示
  const description = document.createElement("p");
  description.textContent =
    "この組み合わせの対策情報を管理します。";

  // 作成した要素をカードに追加
  card.append(label, title, description);

  // 完成したカードを返す
  return card;
}

/**
 * ========================================
 * ⑤ 対策メモの入力画面を作成する
 * ========================================
 */

// 自分のキャラと相手キャラに対応した
// メモ入力欄・保存ボタン・削除ボタンを作成する
function createMatchupMemo(myCharacter, opponentCharacter) {

  // ----------------------------------------
  // ① メモ入力エリア全体を作成
  // ----------------------------------------

  const memoArea = document.createElement("section");
  memoArea.className = "matchup-memo";

  // 見出しを作成
  const heading = document.createElement("h3");
  heading.textContent = "対策メモ";

  // ----------------------------------------
  // ② メモ入力欄を作成
  // ----------------------------------------

  const textarea = document.createElement("textarea");
  textarea.className = "matchup-memo-input";
  textarea.placeholder =
    "確定反撃・横移動方向・相手の連携などを入力...";
  textarea.rows = 6;

  // 保存済みのメモがあれば読み込んで表示
  textarea.value = getMatchupNote(
    myCharacter,
    opponentCharacter
  );

  // ----------------------------------------
  // ③ 保存ボタンを作成
  // ----------------------------------------

  const tableEditor = createMemoTableEditor(legacyMemoTables("free",myCharacter,opponentCharacter));
  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.className = "memo-save-button";
  saveButton.textContent = "保存する";

  // 保存ボタンを押したときの処理
  saveButton.addEventListener("click", () => {

    try {
      // 入力した内容をブラウザに保存
      commitLegacyMemo("free",myCharacter,opponentCharacter,null,textarea.value,tableEditor.getTables());

      // 保存成功のメッセージを表示
      status.textContent = "保存しました！";

    } catch (error) {
      // 保存に失敗した場合
      console.error(error);
      status.textContent = "保存に失敗しました。";
    }
  });

  // ----------------------------------------
  // ④ 削除ボタンを作成
  // ----------------------------------------

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "memo-delete-button";
  deleteButton.textContent = "削除する";

  // 削除ボタンを押したときの処理
  deleteButton.addEventListener("click", () => {

    // 誤操作を防ぐため、削除前に確認する
    const confirmed = confirm(
      "この組み合わせの対策メモを削除しますか？"
    );

    // キャンセルされた場合は何もしない
    if (!confirmed) return;

    try {
      // 保存済みのメモを削除
      commitLegacyMemo("free",myCharacter,opponentCharacter,null,"",[],true);
      tableEditor.reset();

      // 入力欄も空にする
      textarea.value = "";

      // 削除完了のメッセージを表示
      status.textContent = "削除しました。";

    } catch (error) {
      console.error(error);
      status.textContent = "削除に失敗しました。";
    }
  });

  // ----------------------------------------
  // ⑤ 操作結果を表示する場所を作成
  // ----------------------------------------

  const status = document.createElement("p");
  status.className = "memo-status";
  status.setAttribute("role", "status");

  // ----------------------------------------
  // ⑥ 作成した部品を画面にまとめる
  // ----------------------------------------

  const buttonArea = document.createElement("div");
  buttonArea.className = "memo-buttons";
  buttonArea.append(saveButton, deleteButton);

  memoArea.append(
    heading,
    textarea,
    tableEditor.root,
    buttonArea,
    status
  );

  // 完成したメモ入力画面を返す
  return memoArea;
}

/**
 * ========================================
 * ⑥ 項目別対策メモの入力画面を作成
 * ========================================
 *
 * 確定反撃・横移動・立ち回りなどの
 * メモ入力欄を自動的に作成する
 *
 * ※ 既存の自由メモは変更しない
 */

function createCategoryMemoArea(myCharacter, opponentCharacter) {

  // ----------------------------------------
  // ① 項目別メモ全体の表示領域を作成
  // ----------------------------------------

  const area = document.createElement("section");
  area.className = "category-memo-area";

  // 見出しを作成する
  const heading = document.createElement("h3");
  heading.textContent = "項目別対策メモ";

  area.appendChild(heading);

  // ----------------------------------------
  // ② 項目の数だけ入力欄を作成する
  // ----------------------------------------

  // MATCHUP_CATEGORIES は
  // category-storage.js で定義した項目一覧
  MATCHUP_CATEGORIES.forEach((category) => {

    // 1項目分のカードを作成
    const card = document.createElement("div");
    card.className = "category-memo-card";

    // 項目名を表示する
    const title = document.createElement("h4");
    title.textContent = category.name;

    // ----------------------------------------
    // ③ メモ入力欄を作成する
    // ----------------------------------------

    const textarea = document.createElement("textarea");
    textarea.className = "category-memo-input";
    textarea.rows = 5;
    textarea.placeholder = `${category.name}の対策を入力...`;

    // 保存済みのメモを読み込んで表示する
    textarea.value = getCategoryNote(
      myCharacter,
      opponentCharacter,
      category.id
    );

    // ----------------------------------------
    // ④ 保存・削除ボタンを作成する
    // ----------------------------------------

    const buttons = document.createElement("div");
    buttons.className = "category-memo-buttons";

    const tableEditor=createMemoTableEditor(legacyMemoTables("category",myCharacter,opponentCharacter,category.id));
    // 保存ボタン
    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "category-save-button";
    saveButton.textContent = "保存する";

    // 削除ボタン
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "category-delete-button";
    deleteButton.textContent = "削除する";

    // ----------------------------------------
    // ⑤ 操作結果を表示する場所を作成
    // ----------------------------------------

    const status = document.createElement("p");
    status.className = "category-memo-status";
    status.setAttribute("role", "status");

    // ----------------------------------------
    // ⑥ 保存ボタンを押したときの処理
    // ----------------------------------------

    saveButton.addEventListener("click", () => {

      try {
        // 現在の入力内容を、このキャラと項目に保存
        commitLegacyMemo("category",myCharacter,opponentCharacter,category.id,textarea.value,tableEditor.getTables());

        // 保存成功のメッセージを表示
        status.textContent = "保存しました！";

      } catch (error) {
        // 保存に失敗した場合
        console.error(error);
        status.textContent = "保存に失敗しました。";
      }
    });

    // ----------------------------------------
    // ⑦ 削除ボタンを押したときの処理
    // ----------------------------------------

    deleteButton.addEventListener("click", () => {

      // 削除前に確認メッセージを表示する
      const confirmed = confirm(
        `${category.name}のメモを削除しますか？`
      );

      // キャンセルした場合は何もしない
      if (!confirmed) return;

      try {
        // この項目のメモだけ削除する
        commitLegacyMemo("category",myCharacter,opponentCharacter,category.id,"",[],true);
        tableEditor.reset();

        // 画面上の入力欄も空にする
        textarea.value = "";

        // 削除完了のメッセージを表示
        status.textContent = "削除しました。";

      } catch (error) {
        console.error(error);
        status.textContent = "削除に失敗しました。";
      }
    });

    // ----------------------------------------
    // ⑧ 作成した部品をカードにまとめる
    // ----------------------------------------

    buttons.append(saveButton, deleteButton);

    card.append(
      title,
      textarea,
      tableEditor.root,
      buttons,
      status
    );

    // 完成したカードを全体の表示領域に追加
    area.appendChild(card);
  });

  // ----------------------------------------
  // ⑨ 完成した項目別メモ画面を返す
  // ----------------------------------------

  return area;
}
