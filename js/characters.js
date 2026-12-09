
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

function createCharacterSelect(labelText, characters, id) {
  // 選択欄全体を囲む要素
  const container = document.createElement("div");
  container.className = "character-select";

  // 選択欄のラベルを作成
  const label = document.createElement("label");
  label.textContent = labelText;
  label.htmlFor = id;

  // プルダウン（選択欄）を作成
  const select = document.createElement("select");
  select.id = id;

  // 最初に表示する案内文
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "キャラクターを選択";
  select.appendChild(placeholder);

  // キャラクターを1人ずつ選択肢に追加
  characters.forEach((character) => {
    const option = document.createElement("option");

    option.value = character;
    option.textContent = character;

    select.appendChild(option);
  });

  // ラベルと選択欄をまとめる
  container.append(label, select);

  return container;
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
      data.myCharacters,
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

  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.className = "memo-save-button";
  saveButton.textContent = "保存する";

  // 保存ボタンを押したときの処理
  saveButton.addEventListener("click", () => {

    try {
      // 入力した内容をブラウザに保存
      saveMatchupNote(
        myCharacter,
        opponentCharacter,
        textarea.value
      );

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
      deleteMatchupNote(
        myCharacter,
        opponentCharacter
      );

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
        saveCategoryNote(
          myCharacter,
          opponentCharacter,
          category.id,
          textarea.value
        );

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
        deleteCategoryNote(
          myCharacter,
          opponentCharacter,
          category.id
        );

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
