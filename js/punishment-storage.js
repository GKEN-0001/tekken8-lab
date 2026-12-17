
/**
 * ========================================
 * 確定反撃リストの保存・管理
 * ========================================
 *
 * 自分のキャラ × 相手キャラごとに
 * 確定反撃データを保存する。
 *
 * 保存先：ブラウザのlocalStorage
 *
 * ※ 既存の自由メモや項目別メモとは
 *    別の保存領域を使用する。
 */

// 確定反撃データ専用の保存キー
const PUNISHMENT_STORAGE_KEY = "tekken8-lab-punishment-list";


/**
 * 保存済みの確定反撃データをすべて取得する
 */
function getAllPunishmentData() {

  // ブラウザに保存されているデータを取得
  const savedData = localStorage.getItem(
    PUNISHMENT_STORAGE_KEY
  );

  // データがまだなければ空のオブジェクトを返す
  if (!savedData) {
    return {};
  }

  // JSON形式の文字列をJavaScriptのデータに変換
  try {
    const parsedData = JSON.parse(savedData);

    // 不正なデータ形式なら空のオブジェクトを返す
    if (
      parsedData === null ||
      typeof parsedData !== "object" ||
      Array.isArray(parsedData)
    ) {
      return {};
    }

    return parsedData;

  } catch (error) {

    // 読み込みに失敗した場合はエラーを表示
    console.error(
      "確定反撃データの読み込みに失敗しました",
      error
    );

    return {};
  }
}


/**
 * キャラクターの組み合わせを保存用キーに変換する
 *
 * 例：
 * リディア × ニーナ
 * → '["リディア","ニーナ"]'
 */
function createPunishmentMatchupKey(
  myCharacter,
  opponentCharacter
) {

  return JSON.stringify([
    myCharacter,
    opponentCharacter
  ]);
}


/**
 * 指定したキャラの組み合わせに登録されている
 * 確定反撃リストを取得する
 */
function getPunishmentList(
  myCharacter,
  opponentCharacter
) {

  // 保存済みの全データを取得
  const allData = getAllPunishmentData();

  // キャラの組み合わせからキーを作成
  const matchupKey = createPunishmentMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // この組み合わせのデータを取得
  const list = allData[matchupKey];

  // 配列で保存されていれば返す
  // 未登録なら空の配列を返す
  return Array.isArray(list) ? list : [];
}


/**
 * 確定反撃データを1件追加する
 *
 * punishmentDataには以下の情報を入れる
 *
 * moveName       : 相手の技名
 * command        : 相手のコマンド
 * guardFrames    : ガード時フレーム
 * punishMove     : 自分の確定反撃
 * note           : 補足メモ
 * gifUrl         : GIFのURL（後で使用）
 */
function addPunishment(
  myCharacter,
  opponentCharacter,
  punishmentData
) {

  // 全データを取得
  const allData = getAllPunishmentData();

  // 保存先となるキャラの組み合わせを取得
  const matchupKey = createPunishmentMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // 既存のリストを取得
  const list = getPunishmentList(
    myCharacter,
    opponentCharacter
  );

  // 新しい技データを作成
  const newPunishment = {

    // 他の技と区別するための一意なID
    id: crypto.randomUUID(),

    // 相手の技名
    moveName: punishmentData.moveName || "",

    // 相手のコマンド
    command: punishmentData.command || "",

    // ガード時フレーム
    guardFrames: punishmentData.guardFrames ?? "",

    // 自分の確定反撃
    punishMove: punishmentData.punishMove || "",

    // 補足メモ
    note: punishmentData.note || "",
    tables: normalizeMemoTables(punishmentData.tables),

    // インターネット上のGIF画像URL
    gifUrl: punishmentData.gifUrl || "",

    // PCからアップロードしたGIFの保存ID
    gifId: punishmentData.gifId || "",


    // 登録した日時
    createdAt: new Date().toISOString()
  };

  // リストの末尾に新しい技を追加
  list.push(newPunishment);

  // 更新したリストを全データに反映
  allData[matchupKey] = list;

  // ブラウザに保存する
  localStorage.setItem(
    PUNISHMENT_STORAGE_KEY,
    JSON.stringify(allData)
  );

  // 追加した技データを返す
  return newPunishment;
}


/**
 * 登録済みの確定反撃データを編集する
 *
 * punishmentId：編集する技のID
 * updatedData ：変更後の内容
 */
function updatePunishment(
  myCharacter,
  opponentCharacter,
  punishmentId,
  updatedData
) {

  // 全データを取得
  const allData = getAllPunishmentData();

  // キャラの組み合わせを取得
  const matchupKey = createPunishmentMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // この組み合わせの技リストを取得
  const list = getPunishmentList(
    myCharacter,
    opponentCharacter
  );

  // 編集対象の技を探す
  const index = list.findIndex(
    (item) => item.id === punishmentId
  );

  // 対象が見つからなければ編集しない
  if (index === -1) {
    return false;
  }

  // 既存のIDや登録日時は残しつつ内容を更新
  list[index] = {
    ...list[index],
    ...updatedData,
    id: list[index].id,
    createdAt: list[index].createdAt
  };

  // 更新日時を追加
  list[index].updatedAt = new Date().toISOString();

  // 更新したリストを保存
  allData[matchupKey] = list;

  localStorage.setItem(
    PUNISHMENT_STORAGE_KEY,
    JSON.stringify(allData)
  );

  return true;
}


/**
 * 登録済みの確定反撃データを1件削除する
 */
function deletePunishment(
  myCharacter,
  opponentCharacter,
  punishmentId
) {

  // 全データを取得
  const allData = getAllPunishmentData();

  // キャラの組み合わせを取得
  const matchupKey = createPunishmentMatchupKey(
    myCharacter,
    opponentCharacter
  );

  // この組み合わせの技リストを取得
  const list = getPunishmentList(
    myCharacter,
    opponentCharacter
  );

  // 指定したID以外の技だけを残す
  const updatedList = list.filter(
    (item) => item.id !== punishmentId
  );

  // 削除対象が存在しなければ何もしない
  if (updatedList.length === list.length) {
    return false;
  }

  // 削除後のリストを保存
  allData[matchupKey] = updatedList;

  localStorage.setItem(
    PUNISHMENT_STORAGE_KEY,
    JSON.stringify(allData)
  );

  return true;
}

/**
 * ========================================
 * 使用中のGIF IDを取得する
 * ========================================
 *
 * 保存されている全キャラクターの
 * 確定反撃データを調べて、
 * 使用中のGIF IDを一覧にする。
 *
 * 戻り値：
 *   使用中のGIF IDの配列
 */
function getUsedPunishmentGifIds() {

  // ① 全キャラクターの確定反撃データを取得
  const allData = getAllPunishmentData();

  // ② GIF IDの重複を防ぐためSetを使用
  const usedIds = new Set();

  // ③ キャラクターの組み合わせごとに確認
  Object.values(allData).forEach((punishmentList) => {

    // データが配列でない場合は処理しない
    if (!Array.isArray(punishmentList)) {
      return;
    }

    // ④ 登録されている技を1件ずつ確認
    punishmentList.forEach((item) => {

      // アップロード済みGIFのIDがある場合
      if (item.gifId) {

        // 使用中のGIF IDとして記録する
        usedIds.add(item.gifId);
      }
    });
  });

  // ⑤ Setを配列に変換して返す
  for (const id of labUsedMedia()) usedIds.add(id);
  return Array.from(usedIds);
}
