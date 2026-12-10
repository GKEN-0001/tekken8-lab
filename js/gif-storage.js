
/**
 * ========================================
 * GIFファイル保存機能
 * ========================================
 *
 * IndexedDBというブラウザ内の
 * データベースを利用する。
 *
 * GIFファイル本体を保存するための
 * データベースを準備する。
 */

// データベースの名前
const GIF_DB_NAME = "tekken8-lab-gifs";

// データベースのバージョン
const GIF_DB_VERSION = 1;

// GIFを保存する場所の名前
const GIF_STORE_NAME = "gifs";

/**
 * GIF用データベースを開く
 *
 * 戻り値：
 *   成功 → データベース
 *   失敗 → エラー
 */
function openGifDatabase() {

  // データベースを開く処理は
  // 非同期なのでPromiseを使用する
  return new Promise((resolve, reject) => {

    // IndexedDBを利用できるか確認する
    if (!window.indexedDB) {
      reject(new Error("IndexedDBが利用できません。"));
      return;
    }

    // 指定した名前のデータベースを開く
    const request = indexedDB.open(
      GIF_DB_NAME,
      GIF_DB_VERSION
    );

    // ----------------------------------------
    // 初回作成時の処理
    // ----------------------------------------

    request.onupgradeneeded = (event) => {

      // 作成または更新中のデータベース
      const db = event.target.result;

      // GIF保存場所がまだなければ作成する
      if (!db.objectStoreNames.contains(GIF_STORE_NAME)) {

        // idを使ってGIFを管理する
        db.createObjectStore(
          GIF_STORE_NAME,
          { keyPath: "id" }
        );
      }
    };

    // ----------------------------------------
    // 正常に開けた場合
    // ----------------------------------------

    request.onsuccess = () => {

      // データベースを呼び出し元に渡す
      resolve(request.result);
    };

    // ----------------------------------------
    // 開けなかった場合
    // ----------------------------------------

    request.onerror = () => {

      // エラー内容を呼び出し元に渡す
      reject(
        request.error ||
        new Error("GIFデータベースを開けませんでした。")
      );
    };

    // 別のタブなどでデータベースの
    // バージョン更新が必要になった場合
    request.onblocked = () => {
      console.warn(
        "GIFデータベースの更新がブロックされています。"
      );
    };
  });
}

/**
 * ========================================
 * GIFファイルをIndexedDBに保存する
 * ========================================
 *
 * file：PCから選択したGIFファイル
 *
 * 戻り値：
 *   保存に成功 → GIFを識別するID
 *   保存に失敗 → エラー
 */
async function saveGifFile(file) {

  // ----------------------------------------
  // ① GIFファイルかどうか確認する
  // ----------------------------------------

  // ファイルが選択されていない場合
  if (!file) {
    throw new Error("GIFファイルを選択してください。");
  }

  // GIF以外のファイルは保存しない
  if (file.type !== "image/gif") {
    throw new Error("GIF形式のファイルを選択してください。");
  }


    // GIFファイルの最大サイズを300MBに設定する
    const maxSize = 300 * 1024 * 1024;


  if (file.size > maxSize) {
    throw new Error("GIFファイルは300MB以下にしてください。");
  }

  // ----------------------------------------
  // ② GIFを識別するIDを作成する
  // ----------------------------------------

  // 保存するGIFごとに固有のIDを付ける
  const gifId = crypto.randomUUID();

  // ----------------------------------------
  // ③ GIF用データベースを開く
  // ----------------------------------------

  const db = await openGifDatabase();

  // ----------------------------------------
  // ④ GIFファイルを保存する
  // ----------------------------------------

  try {

    // データベースへの保存完了を待つ
    await new Promise((resolve, reject) => {

      // 書き込み可能な処理を開始する
      const transaction = db.transaction(
        GIF_STORE_NAME,
        "readwrite"
      );

      // GIFの保存場所を取得する
      const store = transaction.objectStore(
        GIF_STORE_NAME
      );

      // GIFファイル本体と情報を保存する
      store.put({
        id: gifId,
        file: file,
        fileName: file.name,
        createdAt: new Date().toISOString()
      });

      // 保存処理がすべて完了した場合
      transaction.oncomplete = () => {
        resolve();
      };

      // 保存処理が失敗した場合
      transaction.onerror = () => {
        reject(
          transaction.error ||
          new Error("GIFの保存に失敗しました。")
        );
      };

      // 保存処理が中断された場合
      transaction.onabort = () => {
        reject(
          transaction.error ||
          new Error("GIFの保存が中断されました。")
        );
      };
    });

    // 保存したGIFのIDを返す
    return gifId;

  } finally {

    // 処理が終わったらデータベースを閉じる
    db.close();
  }
}

/**
 * ========================================
 * 保存済みのGIFファイルを取得する
 * ========================================
 *
 * gifId：保存したGIFの識別ID
 *
 * 戻り値：
 *   見つかった場合 → GIFの保存データ
 *   見つからない場合 → null
 */
async function getGifFile(gifId) {

  // ① GIFのIDが指定されているか確認する
  if (!gifId) {
    return null;
  }

  // ② GIF用データベースを開く
  const db = await openGifDatabase();

  try {

    // ③ 保存済みGIFを検索する
    const gifData = await new Promise((resolve, reject) => {

      // 読み取り専用でデータベースを開く
      const transaction = db.transaction(
        GIF_STORE_NAME,
        "readonly"
      );

      // GIFの保存場所を取得する
      const store = transaction.objectStore(
        GIF_STORE_NAME
      );

      // 指定したIDのGIFを検索する
      const request = store.get(gifId);

      // GIFの取得に成功した場合
      request.onsuccess = () => {
        resolve(request.result || null);
      };

      // GIFの取得に失敗した場合
      request.onerror = () => {
        reject(
          request.error ||
          new Error("GIFの取得に失敗しました。")
        );
      };

      // 処理が中断された場合
      transaction.onabort = () => {
        reject(
          transaction.error ||
          new Error("GIFの取得が中断されました。")
        );
      };
    });

    // ④ 取得したGIFデータを返す
    return gifData;

  } finally {

    // ⑤ 処理終了後にデータベースを閉じる
    db.close();
  }
}

/**
 * ========================================
 * 保存済みのGIFファイルを削除する
 * ========================================
 *
 * gifId：削除するGIFの識別ID
 *
 * 戻り値：
 *   削除成功 → true
 *   IDがない → false
 */
async function deleteGifFile(gifId) {

  // ① 削除するGIFのIDを確認する
  if (!gifId) {
    return false;
  }

  // ② GIF用データベースを開く
  const db = await openGifDatabase();

  try {

    // ③ GIFを削除する処理を実行する
    await new Promise((resolve, reject) => {

      // 書き込み可能な処理を開始する
      const transaction = db.transaction(
        GIF_STORE_NAME,
        "readwrite"
      );

      // GIFの保存場所を取得する
      const store = transaction.objectStore(
        GIF_STORE_NAME
      );

      // 指定したIDのGIFを削除する
      store.delete(gifId);

      // 削除処理が完了した場合
      transaction.oncomplete = () => {
        resolve();
      };

      // 削除処理が失敗した場合
      transaction.onerror = () => {
        reject(
          transaction.error ||
          new Error("GIFの削除に失敗しました。")
        );
      };

      // 削除処理が中断された場合
      transaction.onabort = () => {
        reject(
          transaction.error ||
          new Error("GIFの削除が中断されました。")
        );
      };
    });

    // ④ 削除成功を返す
    return true;

  } finally {

    // ⑤ 処理終了後にデータベースを閉じる
    db.close();
  }
}

/**
 * ========================================
 * 保存済みGIFの一覧を取得する
 * ========================================
 *
 * 戻り値：
 *   保存されているGIFデータの配列
 *
 * GIFが1つもない場合は空の配列を返す
 */
async function getAllGifFiles() {

  // ① GIF用データベースを開く
  const db = await openGifDatabase();

  try {

    // ② 保存済みGIFの一覧を取得する
    const gifList = await new Promise((resolve, reject) => {

      // 読み取り専用でデータベースを開く
      const transaction = db.transaction(
        GIF_STORE_NAME,
        "readonly"
      );

      // GIFの保存場所を取得する
      const store = transaction.objectStore(
        GIF_STORE_NAME
      );

      // 保存されているGIFをすべて取得する
      const request = store.getAll();

      // 一覧の取得に成功した場合
      request.onsuccess = () => {

        // GIFの一覧を返す
        resolve(request.result || []);
      };

      // 一覧の取得に失敗した場合
      request.onerror = () => {
        reject(
          request.error ||
          new Error("GIF一覧の取得に失敗しました。")
        );
      };

      // 処理が中断された場合
      transaction.onabort = () => {
        reject(
          transaction.error ||
          new Error("GIF一覧の取得が中断されました。")
        );
      };
    });

    // ③ 取得したGIF一覧を返す
    return gifList;

  } finally {

    // ④ 処理終了後にデータベースを閉じる
    db.close();
  }
}

/**
 * ========================================
 * GIFファイル選択フォームを作成する
 * ========================================
 *
 * PCからGIFファイルを選択するための
 * 入力フォームを作成する。
 *
 * onSelected：
 *   GIF選択後に実行する処理
 */
function createGifFileInput(onSelected) {

  // ----------------------------------------
  // ① フォーム全体を作成する
  // ----------------------------------------

  const container = document.createElement("div");
  container.className = "gif-file-input-container";

  // ----------------------------------------
  // ② 説明文を作成する
  // ----------------------------------------

  const label = document.createElement("label");
  label.textContent = "GIFファイルを選択";

  // ----------------------------------------
  // ③ ファイル選択欄を作成する
  // ----------------------------------------

  const input = document.createElement("input");

  // ========================================
  // GIF保存中の二重選択を防止する
  // ========================================

  // ファイル選択中かどうかを管理する
  let isProcessing = false;

  // ファイル選択欄を無効化・有効化する関数
  function setProcessing(processing) {

    // 現在の処理状態を記録する
    isProcessing = processing;

    // 保存中はファイル選択欄を押せなくする
    input.disabled = isProcessing;
  }

  // 外部から保存状態を変更できるようにする
  container.setProcessing = setProcessing;


  // ファイル選択用の入力欄にする
  input.type = "file";

  // GIF画像だけ選択できるようにする
  input.accept = "image/gif,.gif";

  // ----------------------------------------
  // ④ 選択したファイルを確認する
  // ----------------------------------------

  input.addEventListener("change", () => {

    // 選択されたファイルを取得する
    const file = input.files?.[0];

    // ファイルが選択されていない場合
    if (!file) {
      return;
    }

    // GIF形式か確認する
    if (file.type !== "image/gif") {
      alert("GIFファイルを選択してください。");
      input.value = "";
      return;
    }

    // 300MB以下か確認する
    const maxSize = 300 * 1024 * 1024;

    if (file.size > maxSize) {
      alert("GIFファイルは300MB以下にしてください。");
      input.value = "";
      return;
    }

    // ----------------------------------------
    // ⑤ 選択したGIFを外部に渡す
    // ----------------------------------------

    // 呼び出し元にGIFファイルを渡す
    if (typeof onSelected === "function") {
      onSelected(file);
    }
  });

  // ----------------------------------------
  // ⑥ フォームを組み立てる
  // ----------------------------------------

  container.append(label, input);

  // 完成したフォームを返す
  return container;
}


/**
 * onSaved：GIF保存成功時の処理
 * onSavingChange：保存中の状態を通知する処理
 * onSaveError：GIF保存失敗時の処理
 */
function createGifUploadArea(onSaved, onSavingChange, onSaveError) {

  // GIFアップロードエリアを作成する
  const container = document.createElement("div");
  container.className = "gif-upload-area";

  // 保存状況を表示する
  const status = document.createElement("p");
  status.className = "gif-upload-status";
  status.setAttribute("role", "status");


  // ========================================
  // GIFの保存状態を通知する
  // ========================================
  function notifySaving(isSaving) {

    // GIF保存中はファイル選択欄を無効化する
    // 保存が終了したら再び選択可能にする
    fileInput.setProcessing(isSaving);

    // 登録フォーム側にも保存状態を通知する
    // 登録ボタンの有効・無効を切り替えるため
    if (typeof onSavingChange === "function") {
      onSavingChange(isSaving);
    }
  }


  // GIFファイル選択欄を作成する
  const fileInput = createGifFileInput(async (file) => {

    // 保存開始を通知する
    notifySaving(true);
    status.textContent = "GIFを保存しています...";

    try {

      // 選択したGIFをIndexedDBに保存する
      const gifId = await saveGifFile(file);

      // 保存成功を表示する
      status.textContent = `保存しました：${file.name}`;

      // 保存したGIFのIDを呼び出し元に渡す
      if (typeof onSaved === "function") {
        onSaved(gifId);
      }

    } catch (error) {

      // 保存エラーをコンソールに出力する
      console.error("GIF保存エラー:", error);

      // ========================================
      // GIF保存失敗を呼び出し元に通知する
      // ========================================

      // 保存に失敗したことを画面側へ通知する
      if (typeof onSaveError === "function") {
        onSaveError(error);
      }


      // 保存失敗を画面に表示する
      status.textContent =
        error.message || "GIFの保存に失敗しました。";

    } finally {

      // 成功・失敗にかかわらず保存終了を通知する
      notifySaving(false);
    }
  });

  // ファイル選択欄と保存状況を配置する
  container.append(fileInput, status);

  // 完成したエリアを返す
  return container;
}

/**
 * ========================================
 * 保存済みGIFの容量を確認する
 * ========================================
 *
 * IndexedDBに保存されているGIFの
 * ファイル数と合計容量を取得する。
 */
async function getGifStorageInfo() {

  // ① 保存済みGIFをすべて取得する
  const gifFiles = await getAllGifFiles();

  // ② GIFの合計容量を計算する
  const totalBytes = gifFiles.reduce((total, record) => {

    // ファイルが存在する場合だけサイズを加算する
    return total + (record.file?.size || 0);

  }, 0);

  // ③ バイトをMBに変換する
  const totalMB = totalBytes / (1024 * 1024);

  // ④ GIFの保存情報を返す
  return {
    count: gifFiles.length,
    totalBytes: totalBytes,
    totalMB: Number(totalMB.toFixed(2))
  };
}

/**
 * ========================================
 * 未使用GIFを検出する
 * ========================================
 *
 * savedGifIds：
 *   技データで使用されているGIFのID一覧
 *
 * 戻り値：
 *   どの技にも使われていないGIFの一覧
 *
 * 注意：
 *   この関数は検出するだけ。
 *   GIFファイルは削除しない。
 */
async function findUnusedGifFiles(savedGifIds) {

  // ① IndexedDBから全GIFを取得する
  const allGifFiles = await getAllGifFiles();

  // ② 使用中のGIF IDを高速に検索できる形にする
  const usedIds = new Set(savedGifIds);

  // ③ 使用されていないGIFだけを抽出する
  const unusedGifFiles = allGifFiles.filter((record) => {

    // 使用中のID一覧に含まれなければ未使用と判定
    return !usedIds.has(record.id);

  });

  // ④ 未使用GIFの一覧を返す
  return unusedGifFiles;
}

/**
 * ========================================
 * 未使用GIFの保存情報を取得する
 * ========================================
 *
 * 使用中のGIF IDと照合して、
 * 未使用GIFの件数と合計容量を返す。
 *
 * この関数ではGIFを削除しない。
 */
async function getUnusedGifStorageInfo() {

  // ① 確定反撃データで使用中のGIF IDを取得する
  const usedIds = getUsedPunishmentGifIds();

  // ② 未使用GIFの一覧を取得する
  const unusedFiles = await findUnusedGifFiles(usedIds);

  // ③ 未使用GIFの合計容量を計算する
  const totalBytes = unusedFiles.reduce((total, record) => {

    // GIFファイルがある場合だけ容量を加算する
    return total + (record.file?.size || 0);

  }, 0);

  // ④ バイトをMBに変換する
  const totalMB = totalBytes / (1024 * 1024);

  // ⑤ 件数と容量を返す
  return {
    count: unusedFiles.length,
    totalBytes: totalBytes,
    totalMB: Number(totalMB.toFixed(2))
  };
}

/**
 * ========================================
 * GIF保存容量の表示エリアを作成する
 * ========================================
 *
 * IndexedDBに保存されているGIFの
 * 件数・合計容量・未使用容量を表示する。
 *
 * この関数ではGIFを削除しない。
 */
function createGifStoragePanel() {

  // ① パネル全体を作成する
  const panel = document.createElement("section");
  panel.className = "gif-storage-panel";

  // ② タイトルを作成する
  const title = document.createElement("h3");
  title.textContent = "GIFストレージ管理";

  // ③ 保存容量を表示するエリア
  const info = document.createElement("div");
  info.className = "gif-storage-info";

  // ④ 容量情報を取得して表示する
  async function refreshStorageInfo() {

    // 読み込み中の表示
    info.textContent = "GIFの保存容量を確認しています...";

    try {

      // 全GIFの保存情報を取得する
      const total = await getGifStorageInfo();

      // 未使用GIFの保存情報を取得する
      const unused = await getUnusedGifStorageInfo();

      // ========================================
      // 未使用GIFの件数で削除ボタンを制御する
      // ========================================

      // 未使用GIFが1個以上あれば削除ボタンを有効にする
      // 0個の場合は押せない状態にする
      deleteUnusedButton.disabled = unused.count === 0;

      // ボタンの文字にも未使用GIFの件数を表示する
      deleteUnusedButton.textContent =
        `未使用GIFを削除（${unused.count}個）`;


      // ========================================
      // 使用中GIFの容量を計算する
      // ========================================

      // 保存済みGIFの合計から未使用GIFを引く
      // これで現在使われているGIFの容量が分かる
      const usedCount = total.count - unused.count;
      const usedMB = total.totalMB - unused.totalMB;

      // 小数点以下2桁に整える
      const formattedUsedMB = usedMB.toFixed(2);

      // ========================================
      // GIFの保存状況を3種類に分けて表示する
      // ========================================

      // 保存済み・使用中・未使用の件数と容量を表示
      // \n は画面上で改行するための記号
      info.textContent =
        `保存済みGIF：${total.count}個 / ${total.totalMB}MB\n` +
        `使用中GIF：${usedCount}個 / ${formattedUsedMB}MB\n` +
        `未使用GIF：${unused.count}個 / ${unused.totalMB}MB`;


    } catch (error) {

      // 取得に失敗した場合はエラーを表示する
      console.error("GIF容量取得エラー:", error);
      info.textContent = "GIFの保存容量を取得できませんでした。";
    }
  }

  // ⑤ 情報を更新するボタンを作成する
  const refreshButton = document.createElement("button");
  refreshButton.type = "button";
  refreshButton.textContent = "容量を更新";

  // ボタンを押したら最新情報を取得する
  refreshButton.addEventListener("click", refreshStorageInfo);

  // ========================================
  // 未使用GIFの削除ボタンを作成する
  // ========================================

  // 削除ボタンを作成する
  const deleteUnusedButton = document.createElement("button");

  // フォームの送信ボタンとして動作しないようにする
  deleteUnusedButton.type = "button";

  // ボタンに表示する文字
  deleteUnusedButton.textContent = "未使用GIFを削除";

  // CSSでデザインを設定するための名前
  deleteUnusedButton.className = "gif-storage-delete-button";

  // 誤操作を防ぐため、最初は押せない状態にする
  deleteUnusedButton.disabled = true;


  // ========================================
  // 未使用GIF削除ボタンを押したときの処理
  // ========================================

  deleteUnusedButton.addEventListener("click", async () => {

    // 編集・登録途中のGIFを誤って消さないよう、画面を再読み込みしてから整理する
    if (document.querySelector(".punishment-edit-form") || document.querySelector(".gif-upload-area input[type=file]:disabled") || [...document.querySelectorAll(".gif-upload-area input[type=file]")].some(input => input.files.length)) {
      alert("編集中または選択中のGIFがあります。保存またはキャンセル後、画面を再読み込みしてから削除してください。");
      return;
    }
    // 現在の未使用GIFを改めて取得する
    const usedIds = getUsedPunishmentGifIds();
    const unusedFiles = await findUnusedGifFiles(usedIds);

    // 未使用GIFがない場合は何もしない
    if (unusedFiles.length === 0) {
      alert("削除できる未使用GIFはありません。");
      return;
    }

    // 削除対象の合計容量を計算する
    const totalMB = unusedFiles.reduce((total, record) => {
      return total + (record.file?.size || 0);
    }, 0) / (1024 * 1024);

    // 削除前に必ずユーザーへ確認する
    const confirmed = confirm(
      `未使用GIF ${unusedFiles.length}個（${totalMB.toFixed(2)}MB）を削除しますか？\n` +
      "削除したGIFは元に戻せません。"
    );

    // キャンセルされた場合は何もしない
    if (!confirmed) {
      return;
    }


    // ========================================
    // 未使用GIFを安全に削除する
    // ========================================

    // 削除処理中はボタンを押せないようにする
    deleteUnusedButton.disabled = true;
    deleteUnusedButton.textContent = "削除中...";

    try {

      // 削除対象のGIFを1件ずつ処理する
      for (const record of unusedFiles) {

        // 削除直前に、現在使用中のGIF IDを再取得する
        // 技に登録されたGIFを誤って削除しないため
        const currentUsedIds = getUsedPunishmentGifIds();

        // 使用中になっていたGIFは削除しない
        if (currentUsedIds.includes(record.id)) {
          continue;
        }

        // IndexedDBから未使用GIFを削除する
        await deleteGifFile(record.id);
      }

      // 削除後の保存容量を画面に反映する
      await refreshStorageInfo();

      // 完了メッセージを表示する
      alert("未使用GIFの削除処理が完了しました。");

    } catch (error) {

      // 削除に失敗した場合はエラーを記録する
      console.error("未使用GIF削除エラー:", error);

      // ユーザーにも失敗を知らせる
      alert("GIFの削除中にエラーが発生しました。");

    } finally {

      // 成功・失敗にかかわらず最新の容量を再確認する
      // 未使用GIFが0個なら削除ボタンは無効になる
      await refreshStorageInfo();
    }

  });

  // 管理パネルにタイトル・容量情報・各ボタンを追加する
  panel.append(title, info, refreshButton, deleteUnusedButton);


  // ⑦ 初回の容量情報を読み込む
  refreshStorageInfo();

  // 完成したパネルを返す
  return panel;
}
