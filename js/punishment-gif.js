
/**
 * ========================================
 * 確定反撃：GIF表示機能
 * ========================================
 *
 * 登録した技のGIF URLを読み取り、
 * 技カード内にGIF画像を表示する。
 *
 * GIFが登録されていない場合は、
 * 何も表示しない。
 */

/**
 * 技のGIF表示エリアを作成する
 *
 * gifUrl：登録済みのGIF画像のURL
 *
 * 戻り値：
 *   GIF表示エリア（HTML要素）
 *   URLがない場合は null
 */
function createPunishmentGif(gifUrl) {

  // ----------------------------------------
  // ① GIF URLが登録されているか確認
  // ----------------------------------------

  // URLが空の場合は表示しない
  if (!gifUrl || !gifUrl.trim()) {
    return null;
  }

  // URLの前後の余分な空白を取り除く
  const url = gifUrl.trim();

  // ----------------------------------------
  // ② URLの形式を確認する
  // ----------------------------------------

  let parsedUrl;

  try {

    // 入力された文字列をURLとして解析する
    parsedUrl = new URL(url);

  } catch (error) {

    // URLとして認識できない場合は表示しない
    console.warn("GIF URLの形式が正しくありません", error);
    return null;
  }

  // http または https のURLのみ許可する
  if (
    parsedUrl.protocol !== "http:" &&
    parsedUrl.protocol !== "https:"
  ) {
    return null;
  }

  // ----------------------------------------
  // ③ GIF表示エリアを作成する
  // ----------------------------------------

  const container = document.createElement("div");
  container.className = "punishment-gif-container";

  // GIF画像の要素を作成する
  const image = document.createElement("img");

  // 登録されたURLを画像の読み込み先に設定
  image.src = parsedUrl.href;

  // 画像が表示できない環境向けの説明
  image.alt = "登録された確定反撃の技GIF";

  // 画面外の画像は必要になったときに読み込む
  image.loading = "lazy";

  // GIF用のCSSクラスを設定する
  image.className = "punishment-gif-image";

  // ----------------------------------------
  // ④ GIFの読み込みに失敗した場合
  // ----------------------------------------

  image.addEventListener("error", () => {

    // 壊れた画像アイコンの代わりに
    // エラーメッセージを表示する
    container.replaceChildren();

    const message = document.createElement("p");
    message.className = "punishment-gif-error";
    message.textContent = "GIFを読み込めませんでした。";

    container.appendChild(message);
  });

  // ----------------------------------------
  // ⑤ 完成した表示エリアを返す
  // ----------------------------------------

  container.appendChild(image);

  return container;
}

/**
 * ========================================
 * アップロード済みGIFの表示エリアを作成
 * ========================================
 *
 * IndexedDBに保存したGIFを読み込み、
 * 画面に表示するための要素を作成する。
 *
 * gifId：
 *   IndexedDBに保存したGIFのID
 */
function createStoredPunishmentGif(gifId) {

  // GIFのIDがない場合は何も表示しない
  if (!gifId) {
    return null;
  }

  // ① GIFを表示するエリアを作成する
  const container = document.createElement("div");
  container.className = "punishment-gif-container";

  // ② GIF画像の表示要素を作成する
  const image = document.createElement("img");
  image.className = "punishment-gif-image";
  image.alt = "アップロードした技のGIF";
  image.loading = "lazy";

  // ③ 読み込み中のメッセージを表示する
  const status = document.createElement("p");
  status.textContent = "GIFを読み込み中...";

  container.append(image, status);

  // ④ IndexedDBからGIFを読み込む
  getGifFile(gifId)
    .then((record) => {

      // 保存されたGIFが見つからない場合
      if (!record || !record.file) {
        status.textContent = "GIFファイルが見つかりません。";
        return;
      }

      // GIFファイルをブラウザで表示できるURLに変換する
      const objectUrl = URL.createObjectURL(record.file);

      // 画像が読み込めたらメッセージを消す
      image.onload = () => {
        status.textContent = "";
      };

      // 画像の読み込みに失敗した場合
      image.onerror = () => {
        status.textContent = "GIFの表示に失敗しました。";
        URL.revokeObjectURL(objectUrl);
      };

      // ⑤ GIF画像を表示する
      image.src = objectUrl;

    })
    .catch((error) => {

      // データ取得に失敗した場合
      console.error("GIF読み込みエラー:", error);
      status.textContent = "GIFを読み込めませんでした。";

    });

  // 完成した表示エリアを返す
  return container;
}
