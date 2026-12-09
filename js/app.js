
/**
 * ========================================
 * TEKKEN 8 LAB
 * ファイル名：app.js
 * 役割：アプリ全体のタブ切り替えを管理する
 * ========================================
 */

// ----------------------------------------
// ① 各タブに表示する情報を定義
// ----------------------------------------

const tabContents = {
  characters: {
    title: "キャラ対策",
    description: "自分の使用キャラと相手キャラを選んで対策を管理します。"
  },
  players: {
    title: "プレイヤー対策",
    description: "対戦相手ごとの特徴や癖を記録します。"
  },
  notes: {
    title: "対策メモ",
    description: "技への対処方法や気づいたことを記録します。"
  },
  training: {
    title: "練習リスト",
    description: "練習したい内容や進捗を管理します。"
  },
  reviews: {
    title: "対戦振り返り",
    description: "試合の反省点や改善点を記録します。"
  }
};

// ----------------------------------------
// ② HTMLから操作対象の要素を取得
// ----------------------------------------

// 各タブの内容を表示するメイン領域
const app = document.getElementById("app");

// ナビゲーションのボタン一覧
const buttons = document.querySelectorAll("nav button");

// ----------------------------------------
// ③ 選択したタブの画面を表示する
// ----------------------------------------

function showTab(tabId) {

  // 選択されたタブの情報を取得
  const tab = tabContents[tabId];

  // 存在しないタブの場合は処理を終了
  if (!tab) return;

  // 前に表示していた内容を削除
  app.innerHTML = "";

  // 画面のタイトルを作成
  const title = document.createElement("h2");
  title.textContent = tab.title;

  // 画面の説明文を作成
  const description = document.createElement("p");
  description.textContent = tab.description;

  // タイトルと説明文を表示
  app.append(title, description);

  // --------------------------------------
  // キャラ対策タブ専用の処理
  // --------------------------------------

  if (tabId === "characters") {

    // キャラクター選択欄を配置する領域
    const selectorArea = document.createElement("div");
    selectorArea.className = "character-selector-area";

    // 先に画面へ追加する
    app.appendChild(selectorArea);

    // characters.jsで定義した関数を呼び出す
    // JSONからキャラクター一覧を読み込んで表示
    renderCharacterSelectors(selectorArea);
  } else {
    const area = document.createElement("div");
    app.append(area);
    renderLabTab(tabId, area);
  }
  app.appendChild(createBackupPanel());

  // --------------------------------------
  // 選択中のタブを赤く表示する
  // --------------------------------------

  buttons.forEach((button) => {

    // 選択中のボタンにactiveクラスを付ける
    button.classList.toggle(
      "active",
      button.dataset.tab === tabId
    );
  });
}

// ----------------------------------------
// ④ ボタンをクリックしたときの処理
// ----------------------------------------

buttons.forEach((button) => {

  button.addEventListener("click", () => {

    // クリックしたタブに画面を切り替える
    showTab(button.dataset.tab);
  });
});

// ----------------------------------------
// ⑤ アプリ起動時の初期表示
// ----------------------------------------

// 最初は「キャラ対策」タブを表示する
showTab("characters");
