
/**
 * ========================================
 * 確定反撃リスト：画面表示用の処理
 * ========================================
 *
 * 技名・コマンド・ガード時フレームなどを
 * 入力するフォームを作成する。
 *
 * 保存処理には punishment-storage.js の
 * addPunishment() を使用する。
 *
 * ※ この段階ではフォームを作る処理のみ。
 *    実際の画面への接続は次のSTEPで行う。
 */


/**
 * 確定反撃の登録フォームを作成する
 *
 * myCharacter       ：自分のキャラ
 * opponentCharacter ：相手キャラ
 */
function createPunishmentForm(
  myCharacter,
  opponentCharacter
) {


  // ========================================
  // GIF URLの入力欄を作成する
  // ========================================

  // 入力欄全体を囲むラベル
  const gifLabel = document.createElement("label");
  gifLabel.className = "punishment-field";

  // 入力欄の項目名
  const gifLabelText = document.createElement("span");
  gifLabelText.textContent = "技のGIF URL（任意）";

  // GIFのURLを入力する欄
  const gifInput = document.createElement("input");
  gifInput.type = "url";
  gifInput.name = "gifUrl";
  gifInput.placeholder = "https://example.com/move.gif";

  // スマホでもURLを入力しやすくする
  gifInput.autocomplete = "url";

  // ラベルの中に項目名と入力欄を配置する
  gifLabel.append(gifLabelText, gifInput);

  // ----------------------------------------
  // ① フォーム全体の枠を作成
  // ----------------------------------------
  const section = document.createElement("section");
  section.className = "punishment-section";

  // 見出しを作成
  const heading = document.createElement("h3");
  heading.textContent = "確定反撃リスト";

  // 説明文を作成
  const description = document.createElement("p");
  description.textContent =
    "相手の技と、それに対する確定反撃を登録できます。";

  // 入力フォームを作成
  const form = document.createElement("form");
  form.className = "punishment-form";

  // ----------------------------------------
  // ② 入力欄を作る共通関数
  // ----------------------------------------

  // 同じような入力欄を何度も作るため、
  // 共通の処理を1つにまとめている
  function createInputField(
    labelText,
    placeholder,
    required = false
  ) {

    // ラベルと入力欄をまとめる枠
    const wrapper = document.createElement("label");
    wrapper.className = "punishment-field";

    // 項目名を表示する
    const label = document.createElement("span");
    label.textContent = labelText;

    // 文字入力欄を作成する
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = placeholder;
    input.required = required;

    // 項目名と入力欄をまとめる
    wrapper.append(label, input);

    // 入力欄も後から使えるように返す
    return { wrapper, input };
  }

  // ----------------------------------------
  // ③ 各入力項目を作成
  // ----------------------------------------

  // 相手の技名（必須）
  const moveNameField = createInputField(
    "相手の技名",
    "例：技A",
    true
  );

  // 相手の技コマンド
  const commandField = createInputField(
    "相手のコマンド",
    "例：df+2"
  );

  // ガード時フレーム
  const guardFramesField = createInputField(
    "ガード時フレーム",
    "例：-15"
  );

  // 自分の確定反撃
  const punishMoveField = createInputField(
    "自分の確定反撃",
    "例：15F始動技"
  );

  // ----------------------------------------
  // ④ 補足メモ欄を作成
  // ----------------------------------------

  const noteWrapper = document.createElement("label");
  noteWrapper.className = "punishment-field";

  const noteLabel = document.createElement("span");
  noteLabel.textContent = "補足メモ";

  const noteInput = document.createElement("textarea");
  noteInput.rows = 3;
  noteInput.placeholder =
    "距離・反撃時の注意点などを入力...";

  noteWrapper.append(noteLabel, noteInput);
  const tableEditor=createMemoTableEditor();

  // ----------------------------------------
  // ⑤ 登録ボタンを作成
  // ----------------------------------------

  const submitButton = document.createElement("button");
  submitButton.type = "submit";
  submitButton.className = "punishment-submit-button";
  submitButton.textContent = "技を登録する";

  // 登録結果を表示する場所
  const status = document.createElement("p");
  status.className = "punishment-status";
  status.setAttribute("role", "status");

  // ----------------------------------------
  // ⑥ 登録ボタンが押されたときの処理
  // ----------------------------------------

  form.addEventListener("submit", (event) => {

    // フォーム送信によるページ再読み込みを防ぐ
    event.preventDefault();
    if (isGifSaving) return;

    // 入力された技名を取得する
    const moveName = moveNameField.input.value.trim();

    // 技名が空の場合は登録しない
    if (!moveName) {
      status.textContent = "相手の技名を入力してください。";
      return;
    }

    // 入力内容を1件の技データにまとめる
    const punishmentData = {

      // 相手の技名
      moveName: moveName,

      // 相手のコマンド
      command: commandField.input.value.trim(),

      // ガード時フレーム
      guardFrames: guardFramesField.input.value.trim(),

      // 自分の確定反撃
      punishMove: punishMoveField.input.value.trim(),

      // 補足メモ
      note: noteInput.value.trim(),
      tables: tableEditor.getTables(),


      // GIF URLを保存する
      gifUrl: gifInput.value.trim(),

      // PCからアップロードしたGIFのIDを保存する
      gifId: selectedGifId

    };

    try {

      // punishment-storage.js の関数を呼び出し、
      // 選択中のキャラの組み合わせに保存する
      addPunishment(
        myCharacter,
        opponentCharacter,
        punishmentData
      );

      // 登録完了メッセージを表示
      status.textContent = "技を登録しました！";

      // 入力フォームを空に戻す
      form.reset();
      tableEditor.reset();
      selectedGifId = "";
      previousGifId = "";
      gifUploadArea.querySelector(".gif-upload-status").textContent = "";

      // 登録したことを他の画面処理へ知らせる
      // 後で作る一覧表示の更新に使用する
      section.dispatchEvent(
        new CustomEvent("punishment-updated", {
          bubbles: true
        })
      );

    } catch (error) {

      // 保存に失敗した場合はエラーを表示
      console.error(
        "確定反撃の登録に失敗しました",
        error
      );

      status.textContent =
        "登録に失敗しました。";
    }
  });


  // ========================================
  // GIFファイルのアップロード欄
  // ========================================

  // 選択・保存したGIFのIDを一時的に保持する
  let selectedGifId = "";


  // GIF保存中かどうかを管理する
  let isGifSaving = false;


  // 新しいGIFの保存が成功するまで
  // 古いGIFのIDを保持するための変数
  let previousGifId = "";




  // ========================================
  // GIFファイルのアップロード処理
  // ========================================

  const gifUploadArea = createGifUploadArea(

    // ① GIFの保存が成功したときの処理
    (gifId) => {

      // 保存したGIFのIDを保持する
      selectedGifId = gifId;

      // ========================================
      // 新しいGIFの保存成功後に古いGIFを削除
      // ========================================

      // 前回のGIFが存在し、
      // 新しいGIFとは異なる場合だけ削除する
      if (previousGifId && previousGifId !== gifId) {

        // 削除するGIFのIDを退避する
        const oldGifId = previousGifId;

        // 新しいGIFの保存が成功したので、
        // 古いGIFをIndexedDBから削除する
        (getUsedPunishmentGifIds().includes(oldGifId) ? Promise.resolve() : deleteGifFile(oldGifId))
          .then(() => {
            console.log("古いGIFを削除しました:", oldGifId);
          })
          .catch((error) => {
            // 削除失敗時はエラーを記録する
            console.error("古いGIFの削除エラー:", error);
          });
      }

      // 古いGIFのIDをリセットする
      previousGifId = "";


      // 保存したIDを確認する
      console.log("保存したGIFのID:", selectedGifId);
    },


    // ========================================
    // GIF保存状態が変わったときの処理
    // ========================================
    (saving) => {



      // GIFの保存開始時に実行する
      if (saving) {

        // 現在のGIFのIDを一時的に退避する
        // この時点では古いGIFを削除しない
        previousGifId = selectedGifId;

        // 保存中は古いGIFを登録対象から外す
        selectedGifId = "";
      }



      // 現在の保存状態を記録する
      isGifSaving = saving;

      // 保存中は登録ボタンを無効化する
      submitButton.disabled = isGifSaving;


      // 保存状態に合わせてボタンの文字を変更する
      submitButton.textContent = isGifSaving
        ? "GIFを保存中..."
        : "技を登録する";
    },

    // ========================================
    // ③ GIF保存に失敗したときの処理
    // ========================================
    (error) => {

      // 前回のGIFが残っている場合はIDを復元する
      // 新しいGIFの保存失敗によって、
      // 以前のGIFが使えなくなるのを防ぐ
      selectedGifId = previousGifId;

      // 一時的に保持していたIDをリセットする
      previousGifId = "";

      // エラーの内容をコンソールに表示する
      console.error("GIF保存失敗・前のGIFを復元:", error);
    }
  );


  // ----------------------------------------
  // ⑦ 入力項目をフォームに追加する
  // ----------------------------------------

  form.append(
    moveNameField.wrapper,
    commandField.wrapper,
    guardFramesField.wrapper,
    punishMoveField.wrapper,
    noteWrapper,
    tableEditor.root,
    gifLabel,
    gifUploadArea,
    status,
    submitButton
  );

  // ----------------------------------------
  // ⑧ 完成したフォームを返す
  // ----------------------------------------

  section.append(
    heading,
    description,
    form
  );

  return section;
}

/**
 * ========================================
 * 登録済みの確定反撃を一覧表示する
 * ========================================
 *
 * 選択中のキャラの組み合わせに対応する
 * 確定反撃データを読み込み、
 * 技ごとにカード形式で表示する。
 */

function createPunishmentList(
  myCharacter,
  opponentCharacter
) {

  // ----------------------------------------
  // ① 一覧全体の表示領域を作成する
  // ----------------------------------------

  const section = document.createElement("section");
  section.className = "punishment-list-section";

  // 一覧の見出しを作成する
  const heading = document.createElement("h3");
  heading.textContent = "登録済みの確定反撃";

  // 技カードを入れる領域
  const listArea = document.createElement("div");
  listArea.className = "punishment-list-area";

  // 現在の組み合わせの技を検索する
  const search = document.createElement("input");
  search.type = "search";
  search.className = "lab-search";
  search.placeholder = "技名・コマンド・フレーム・メモで検索";
  search.setAttribute("aria-label", "確定反撃を検索");
  search.addEventListener("input", () => renderList());
  section.append(heading, search, listArea);

  // ----------------------------------------
  // ② 一覧を描画する関数
  // ----------------------------------------

  function renderList() {

    // 以前表示したカードを消去する
    listArea.replaceChildren();

    // 選択中のキャラの確定反撃データを取得
    const list = getPunishmentList(
      myCharacter,
      opponentCharacter
    );

    const query = search.value.trim().normalize("NFKC").toLowerCase();
    const filtered = list.filter(item => [item.moveName,item.command,item.guardFrames,item.punishMove,item.note,memoTableText(item.tables)].some(value => String(value ?? "").normalize("NFKC").toLowerCase().includes(query)));
    // 登録データが0件の場合
    if (filtered.length === 0) {

      const emptyMessage = document.createElement("p");
      emptyMessage.className = "punishment-empty";
      emptyMessage.textContent =
        query ? "一致する技がありません。" : "まだ確定反撃が登録されていません。";

      listArea.appendChild(emptyMessage);
      return;
    }

    // ----------------------------------------
    // ③ 登録済みの技を1件ずつ表示する
    // ----------------------------------------

    filtered.forEach((item) => {

      // 技1件分のカードを作成
      const card = document.createElement("article");
      card.className = "punishment-item-card";

      // 技名を表示する
      const moveName = document.createElement("h4");
      moveName.textContent = item.moveName || "技名なし";

      // ガード時フレームを表示する
      const frames = document.createElement("span");
      frames.className = "punishment-item-frames";

      // 数値だけが登録されている場合はFを付ける
      const frameText = String(item.guardFrames ?? "").trim();
      frames.textContent = frameText
        ? (/^-?\d+$/.test(frameText) ? `${frameText}F` : frameText)
        : "フレーム未登録";

      // 相手のコマンドを表示する
      const command = document.createElement("p");
      command.textContent =
        `相手のコマンド：${item.command || "未登録"}`;

      // 自分の確定反撃を表示する
      const punishMove = document.createElement("p");
      punishMove.textContent =
        `自分の確定反撃：${item.punishMove || "未登録"}`;

      // 補足メモを表示する
      const note = document.createElement("p");
      note.className = "punishment-item-note";
      note.textContent =
        item.note || "補足メモなし";

      // ========================================
      // 技カードに削除ボタンを追加する
      // ========================================

      // 削除ボタンを作成する
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "punishment-delete-button";
      deleteButton.textContent = "削除する";

    // GIFの削除完了を待てるようにasyncを追加する
    deleteButton.addEventListener("click", async () => {

        // 誤操作を防ぐため、削除前に確認する
        const confirmed = confirm(
          `「${item.moveName}」を削除しますか？`
        );

        // キャンセルした場合は何もしない
        if (!confirmed) {
          return;
        }

        try {

          // 保存済みデータから指定した技だけを削除する
          const deleted = deletePunishment(
            myCharacter,
            opponentCharacter,
            item.id
          );


        if (deleted) {

        // ========================================
        // 技に紐づくGIFファイルを削除する
        // ========================================

        // PCからアップロードしたGIFがある場合
        if (item.gifId) {

            try {

            // IndexedDBからGIFファイルを削除する
            await deleteGifFile(item.gifId);

            // 削除成功をコンソールに表示する
            console.log("GIFファイルを削除しました:", item.gifId);

            } catch (gifError) {

            // GIF削除に失敗しても技データは削除済み
            console.error("GIF削除エラー:", gifError);

            // ユーザーに削除失敗を知らせる
            alert("技は削除しましたが、GIFファイルの削除に失敗しました。");
            }
        }

        // 技一覧を最新の状態に更新する
        renderList();

        } else {
            alert("削除対象の技が見つかりませんでした。");
          }

        } catch (error) {

          // 削除に失敗した場合はエラーを表示する
          console.error("技の削除に失敗しました", error);
          alert("削除に失敗しました。");
        }
      });


      // ========================================
      // 確定反撃の編集ボタンを追加する
      // ========================================

      // 編集ボタンを作成する
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "punishment-edit-button";
      editButton.textContent = "編集する";

      // 編集ボタンが押されたときの処理
      editButton.addEventListener("click", () => {

        // 編集画面がすでに開いている場合は
        // 二重に表示しないようにする
        if (card.querySelector(".punishment-edit-form")) {
          return;
        }

        // ----------------------------------------
        // 編集フォームを作成する
        // ----------------------------------------

        const editForm = createPunishmentEditForm(
          myCharacter,
          opponentCharacter,
          item,

          // 変更を保存したときの処理
          () => {

            // 最新のデータで一覧を再表示する
            renderList();
          },

          // キャンセルしたときの処理
          () => {

            // 編集フォームだけを画面から消す
            editForm.remove();
          }
        );

        // 技カードの一番下に編集フォームを表示する
        card.appendChild(editForm);
      });


      // ========================================
      // 登録済みの技にGIFを表示する
      // ========================================

      // 技データに保存されているGIF URLから
      // 画像の表示エリアを作成する
      const gifArea = createPunishmentGif(item.gifUrl);

      // ========================================
      // PCからアップロードしたGIFを表示する
      // ========================================

      // 保存されたGIFのIDを使って表示エリアを作成する
      const storedGifArea = createStoredPunishmentGif(item.gifId);

      // GIFが登録されている場合だけカードに追加する
      if (storedGifArea) {
        card.appendChild(storedGifArea);
      }


      // GIFが登録されている場合だけ、
      // 技カードに画像を追加する
      if (gifArea) {
        card.appendChild(gifArea);
      }



    // ----------------------------------------
    // ④ 作成した部品をカードにまとめる
    // ----------------------------------------

    // 技名・フレーム・コマンド・確定反撃・メモと
    // 編集ボタン・削除ボタンを表示する
    card.append(
    moveName,
    frames,
    command,
    punishMove,
    note,
    renderMemoTables(item.tables),
    editButton,
    deleteButton
    );



      // 完成したカードを一覧に追加する
      listArea.appendChild(card);
    });
  }

  // ----------------------------------------
  // ⑤ 最初の一覧表示を実行する
  // ----------------------------------------

  renderList();

  // ----------------------------------------
  // ⑥ 外部から一覧を更新できるようにする
  // ----------------------------------------

  // 登録フォーム側で技が追加されたときに
  // このイベントを受け取って一覧を再表示する
  section.addEventListener(
    "punishment-updated",
    renderList
  );

  // 完成した一覧領域を返す
  return section;
}
