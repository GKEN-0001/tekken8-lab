
/**
 * ========================================
 * TEKKEN 8 LAB
 * ファイル名：storage.js
 * 役割：対策メモの保存・読み込み・削除
 * ========================================
 */

// ----------------------------------------
// ① 保存データの管理名を設定
// ----------------------------------------

// localStorage内で使用する保存先の名前
// 他のアプリのデータと区別するために使用
const STORAGE_KEY = "tekken8-lab-matchup-notes";

// ----------------------------------------
// ② 保存済みのメモをすべて取得する
// ----------------------------------------

function getAllMatchupNotes() {

  // ブラウザ内に保存されたデータを取得
  const savedData = localStorage.getItem(STORAGE_KEY);

  // 保存データが存在しなければ空のオブジェクトを返す
  if (!savedData) {
    return {};
  }

  try {
    // JSON文字列をJavaScriptで扱える形式に変換
    return JSON.parse(savedData);

  } catch (error) {

    // データが壊れている場合はエラーを表示
    console.error("メモの読み込みに失敗しました", error);

    // アプリが停止しないよう空のデータを返す
    return {};
  }
}

// ----------------------------------------
// ③ キャラの組み合わせごとの管理キーを作成
// ----------------------------------------

function createMatchupKey(myCharacter, opponentCharacter) {

  // キャラクターの組み合わせをJSON文字列に変換
  // 例：["リディア","ニーナ"]
  // 自分と相手の順番を区別して管理する
  return JSON.stringify([
    myCharacter,
    opponentCharacter
  ]);
}

// ----------------------------------------
// ④ 指定した組み合わせのメモを取得
// ----------------------------------------

function getMatchupNote(myCharacter, opponentCharacter) {

  // 保存済みのメモをすべて取得
  const notes = getAllMatchupNotes();

  // キャラの組み合わせを表すキーを作成
  const key = createMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // 該当するメモがあれば返す
  // なければ空文字を返す
  return notes[key] || "";
}

// ----------------------------------------
// ⑤ 指定した組み合わせのメモを保存
// ----------------------------------------

function saveMatchupNote(myCharacter, opponentCharacter, note) {

  // 保存済みのメモをすべて取得
  const notes = getAllMatchupNotes();

  // キャラの組み合わせを表すキーを作成
  const key = createMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // 指定した組み合わせのメモを更新
  notes[key] = note;

  // JavaScriptのデータをJSON文字列に変換して保存
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(notes)
  );
}

// ----------------------------------------
// ⑥ 指定した組み合わせのメモを削除
// ----------------------------------------

function deleteMatchupNote(myCharacter, opponentCharacter) {

  // 保存済みのメモをすべて取得
  const notes = getAllMatchupNotes();

  // キャラの組み合わせを表すキーを作成
  const key = createMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // 指定した組み合わせのメモを削除
  delete notes[key];

  // 削除後のデータをブラウザに保存
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(notes)
  );
}
