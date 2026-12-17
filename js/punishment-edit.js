
/**
 * ========================================
 * 確定反撃データの編集フォーム
 * ========================================
 *
 * 登録済みの技を編集するための画面を作る。
 *
 * 既存データを入力欄に表示し、
 * 変更を保存またはキャンセルできる。
 *
 * 保存処理は punishment-storage.js の
 * updatePunishment() を利用する。
 */

/**
 * 確定反撃の編集フォームを作成する
 *
 * myCharacter       ：自分のキャラ
 * opponentCharacter ：相手キャラ
 * item              ：編集対象の技データ
 * onSaved           ：保存後に実行する処理
 * onCancel          ：キャンセル時に実行する処理
 */
function createPunishmentEditForm(
  myCharacter,
  opponentCharacter,
  item,
  onSaved,
  onCancel
) {
  // ========================================
  // 編集画面のGIF管理用変数
  // ========================================

  // 現在登録されているGIFのIDを保持する
  // 新しいGIFを選択した場合は、この変数を更新する
  let selectedGifId = item.gifId || null;

  // GIFの保存処理中かどうかを管理する
  // 保存中に編集内容を確定することを防ぐ
  let isGifSaving = false;

  // ----------------------------------------
  // ① 編集フォーム全体を作成する
  // ----------------------------------------

  const form = document.createElement("form");
  form.className = "punishment-edit-form";

  // 編集フォームの見出し
  const heading = document.createElement("h4");
  heading.textContent = "確定反撃を編集";

  // ----------------------------------------
  // ② 入力欄を作成する共通関数
  // ----------------------------------------

  function createEditField(labelText, value, required = false) {

    // ラベルと入力欄をまとめる
    const wrapper = document.createElement("label");
    wrapper.className = "punishment-field";

    // 項目名を表示する
    const label = document.createElement("span");
    label.textContent = labelText;

    // 文字入力欄を作成する
    const input = document.createElement("input");
    input.type = "text";
    input.value = String(value ?? "");
    input.required = required;

    wrapper.append(label, input);

    return { wrapper, input };
  }

  // ----------------------------------------
  // ③ 保存済みの値を入力欄に設定する
  // ----------------------------------------

  // 相手の技名
  const moveNameField = createEditField(
    "相手の技名",
    item.moveName,
    true
  );

  // 相手のコマンド
  const commandField = createEditField(
    "相手のコマンド",
    item.command
  );

  // ガード時フレーム
  const guardFramesField = createEditField(
    "ガード時フレーム",
    item.guardFrames
  );

  // 自分の確定反撃
  const punishMoveField = createEditField(
    "自分の確定反撃",
    item.punishMove
  );



  // ========================================
  // GIF URLの編集欄を作成する
  // ========================================

  // 保存済みのGIF URLを入力欄に表示する
  const gifUrlField = createEditField(
    "技のGIF URL（任意）",
    item.gifUrl || ""
  );

  // ========================================
  // 編集画面用のGIFアップロード欄
  // ========================================

  const gifUploadArea = createGifUploadArea(

    // GIFの保存に成功したときの処理
    (gifId) => {

      // 新しく選択したGIFのIDを保持する
      selectedGifId = gifId;
      status.textContent = "新しいGIFを選択しました。変更を保存してください。";
    },

    // GIFの保存状態が変化したときの処理
    (isSaving) => {

      // 現在の保存状態を変数に反映する
      isGifSaving = isSaving;
      saveButton.disabled = isSaving;
      cancelButton.disabled = isSaving;
    },

    // GIFの保存に失敗したときの処理
    (error) => {

      // エラー内容をコンソールに出力する
      console.error("編集用GIFの保存エラー:", error);
    }
  );


  // URL入力に適した入力欄に変更する
  gifUrlField.input.type = "url";

  // URLの入力例を表示する
  gifUrlField.input.placeholder =
    "https://example.com/move.gif";


  // ----------------------------------------
  // ④ 補足メモ欄を作成する
  // ----------------------------------------

  const noteWrapper = document.createElement("label");
  noteWrapper.className = "punishment-field";

  const noteLabel = document.createElement("span");
  noteLabel.textContent = "補足メモ";

  const noteInput = document.createElement("textarea");
  noteInput.rows = 3;

  // 保存済みのメモを表示する
  noteInput.value = item.note || "";

  noteWrapper.append(noteLabel, noteInput);
  const tableEditor=createMemoTableEditor(item.tables);

  // ----------------------------------------
  // ⑤ 保存・キャンセルボタンを作成する
  // ----------------------------------------

  const buttons = document.createElement("div");
  buttons.className = "punishment-edit-buttons";

  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.className = "punishment-edit-save";
  saveButton.textContent = "変更を保存";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "punishment-edit-cancel";
  cancelButton.textContent = "キャンセル";

  // 保存結果やエラーを表示する
  const status = document.createElement("p");
  status.className = "punishment-edit-status";
  status.setAttribute("role", "status");

  // ----------------------------------------
  // ⑥ 変更を保存する処理
  // ----------------------------------------

  form.addEventListener("submit", (event) => {

    // ページが再読み込みされないようにする
    event.preventDefault();

    // ========================================
    // GIFの保存処理中は編集内容を確定しない
    // ========================================

    if (isGifSaving) {

      // ユーザーに保存処理中であることを知らせる
      status.textContent =
        "GIFを保存中です。完了するまでお待ちください。";

      // ここで処理を終了する
      return;
    }

    // 技名が空の場合は保存しない
    const moveName = moveNameField.input.value.trim();

    if (!moveName) {
      status.textContent = "相手の技名を入力してください。";
      return;
    }


  // 編集後のデータをまとめる
  const updatedData = {
    moveName: moveName,
    command: commandField.input.value.trim(),
    guardFrames: guardFramesField.input.value.trim(),
    punishMove: punishMoveField.input.value.trim(),
    note: noteInput.value.trim(),
    tables: tableEditor.getTables(),

    // 編集画面で変更したGIF URLを保存する
    gifUrl: gifUrlField.input.value.trim(),

    // 現在登録されているGIFファイルのIDを引き継ぐ
    // 技名やメモを編集してもGIFとの紐づけを維持する
    gifId: selectedGifId || null
  };


    try {

      // 指定した技の内容を更新する
      const updated = updatePunishment(
        myCharacter,
        opponentCharacter,
        item.id,
        updatedData
      );

      // 更新対象が見つからない場合
      if (!updated) {
        status.textContent =
          "更新対象の技が見つかりませんでした。";
        return;
      }

      // 保存後の処理を呼び出す
      // 後のSTEPで一覧の再表示に使用する
      if (typeof onSaved === "function") {
        onSaved();
      }

    } catch (error) {

      // 保存に失敗した場合はエラーを表示する
      console.error("技の編集に失敗しました", error);
      status.textContent = "変更の保存に失敗しました。";
    }
  });

  // ----------------------------------------
  // ⑦ キャンセルボタンの処理
  // ----------------------------------------

  cancelButton.addEventListener("click", () => {

    if (isGifSaving) return;
    // 元のGIFは保持し、未確定のGIFは容量管理から削除できる
    // データを変更せず編集画面を閉じる
    if (typeof onCancel === "function") {
      onCancel();
    }
  });

  // ----------------------------------------
  // ⑧ フォームを組み立てる
  // ----------------------------------------

  buttons.append(saveButton, cancelButton);



  // ========================================
  // 編集フォームに入力欄を配置する
  // ========================================

  form.append(
    heading,

    // 相手の技名
    moveNameField.wrapper,

    // 相手のコマンド
    commandField.wrapper,

    // ガード時フレーム
    guardFramesField.wrapper,

    // 自分の確定反撃
    punishMoveField.wrapper,

    // GIF URLの編集欄
    gifUrlField.wrapper,

    // NEW：GIFファイルの変更・アップロード欄
    gifUploadArea,

    // 補足メモ
    noteWrapper,
    tableEditor.root,

    // 保存・キャンセルボタン
    buttons,

    // エラーメッセージ表示欄
    status
  );



  // 完成した編集フォームを返す
  return form;
}
