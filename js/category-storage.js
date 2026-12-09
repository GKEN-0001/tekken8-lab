
/**
 * ========================================
 * TEKKEN 8 LAB
 * ファイル名：category-storage.js
 *
 * 役割：
 * キャラの組み合わせごとに
 * 項目別対策メモを保存・読み込みする
 * ========================================
 */

// ----------------------------------------
// ① 保存先の名前を設定する
// ----------------------------------------

// 既存の自由メモとは別の保存先を使用する
const CATEGORY_STORAGE_KEY = "tekken8-lab-category-notes";

// ----------------------------------------
// ② 管理するメモの項目を定義する
// ----------------------------------------

// 各項目のIDと画面に表示する名前を設定
const MATCHUP_CATEGORIES = [
  {
    id: "punishment",
    name: "確定反撃"
  },
  {
    id: "sidestep",
    name: "横移動・横歩き"
  },
  {
    id: "neutral",
    name: "立ち回り・注意技"
  }
];

// ----------------------------------------
// ③ 保存済みの項目別メモをすべて取得
// ----------------------------------------

function getAllCategoryNotes() {

  // ブラウザ内の保存データを取得する
  const savedData = localStorage.getItem(
    CATEGORY_STORAGE_KEY
  );

  // 保存データがない場合は空のデータを返す
  if (!savedData) {
    return {};
  }

  try {

    // JSON形式の文字列をJavaScriptのデータに戻す
    return JSON.parse(savedData);

  } catch (error) {

    // 読み込みに失敗した場合はエラーを表示
    console.error(
      "項目別メモの読み込みに失敗しました",
      error
    );

    // アプリが停止しないように空のデータを返す
    return {};
  }
}

// ----------------------------------------
// ④ キャラの組み合わせを識別する
// ----------------------------------------

function createCategoryMatchupKey(
  myCharacter,
  opponentCharacter
) {

  // 自分と相手のキャラ名を組み合わせて管理する
  // 例：["リディア","ニーナ"]
  return JSON.stringify([
    myCharacter,
    opponentCharacter
  ]);
}

// ----------------------------------------
// ⑤ 指定した項目のメモを取得する
// ----------------------------------------

function getCategoryNote(
  myCharacter,
  opponentCharacter,
  categoryId
) {

  // 保存済みのデータをすべて取得
  const notes = getAllCategoryNotes();

  // キャラの組み合わせを識別するキーを作成
  const matchupKey = createCategoryMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // 該当する組み合わせのメモを取得
  const matchupNotes = notes[matchupKey] || {};

  // 指定した項目のメモを返す
  // 未登録の場合は空文字を返す
  return matchupNotes[categoryId] || "";
}

// ----------------------------------------
// ⑥ 指定した項目のメモを保存する
// ----------------------------------------

function saveCategoryNote(
  myCharacter,
  opponentCharacter,
  categoryId,
  note
) {

  // 保存済みのデータをすべて取得
  const notes = getAllCategoryNotes();

  // キャラの組み合わせを識別するキーを作成
  const matchupKey = createCategoryMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // この組み合わせのデータがなければ新規作成
  if (!notes[matchupKey]) {
    notes[matchupKey] = {};
  }

  // 指定した項目の内容を更新する
  notes[matchupKey][categoryId] = note;

  // 更新したデータをブラウザに保存する
  localStorage.setItem(
    CATEGORY_STORAGE_KEY,
    JSON.stringify(notes)
  );
}

// ----------------------------------------
// ⑦ 指定した項目のメモを削除する
// ----------------------------------------

function deleteCategoryNote(
  myCharacter,
  opponentCharacter,
  categoryId
) {

  // 保存済みのデータをすべて取得
  const notes = getAllCategoryNotes();

  // キャラの組み合わせを識別するキーを作成
  const matchupKey = createCategoryMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // 該当する組み合わせがなければ何もしない
  if (!notes[matchupKey]) {
    return;
  }

  // 指定した項目だけ削除する
  delete notes[matchupKey][categoryId];

  // 更新後のデータを保存する
  localStorage.setItem(
    CATEGORY_STORAGE_KEY,
    JSON.stringify(notes)
  );
}
