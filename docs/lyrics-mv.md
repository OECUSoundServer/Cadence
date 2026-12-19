# 歌詞詳細ページのMV設定

設定先：`lyrics/songs.json` の各曲オブジェクト。

## 既存曲に英語版を追加する

従来の `video` はそのまま残し、`videos` 配列に追加したいバージョンを登録する。

```json
"videos": [
  {
    "lang": "en",
    "label": "English Version",
    "type": "youtube",
    "url": "https://www.youtube.com/embed/EN_VIDEO_ID"
  },
  {
    "lang": "zh-cn",
    "label": "中文版",
    "type": "youtube",
    "url": "https://www.youtube.com/embed/ZH_VIDEO_ID"
  }
]
```

上記は曲オブジェクト内に追加する設定断片。実際の動画IDに置き換え、隣接するプロパティとの間にカンマを入れる。

## 新規曲

`video` を省略し、すべてのバージョンを `videos` に登録してもよい。
旧形式がある場合は最初に表示し、その後は配列の登録順となる。重複登録は避ける。

| 項目 | 意味 |
| --- | --- |
| lang | 言語コード（ja、en、zh-cnなど。省略可） |
| label | 選択ボタンの表示名（省略時は言語名など） |
| type | youtube / iframe / file（省略時 iframe） |
| url | 埋め込みURL、または lyrics/ からの動画ファイル相対パス |
| publish | 公開日時。例: 2027-01-01T12:00:00+09:00 |
| hidden | true で非表示 |

公開済みMVが1件の場合は選択ボタンを表示せず、複数の場合のみ表示する。
歌詞言語の切替とは独立しているため、翻訳歌詞を読んでもMVは切り替わらない。
未公開のMVを完全にアクセスさせたくない場合、公開リポジトリのJSONにURLを載せないこと。
publish、hidden は画面の表示制御であり、アクセス制限ではない。
