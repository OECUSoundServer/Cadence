# Cadence Site Manager v0.1
Cadence のルートに tools フォルダを統合し、Live Server で tools/site-manager/index.html を開く。
VS Codeで編集するにはパスをコピーし Ctrl+P に貼り付ける。ブラウザで開くリンクは編集ではなく閲覧用。
チェック状態はブラウザの localStorage に保存。サイトファイルの自動変更・登録漏れの自動判定は未実装。
guides/index.json を編集して手順を追加できる。id は一意にする。手順の並べ替え時は進捗をリセットする。
公開サイトに管理ツールを載せたくない場合は tools/site-manager を公開対象から除外する（既存公開設定は変更していない）。
