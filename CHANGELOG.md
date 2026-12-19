# 更新紀錄

這個檔案記錄 StoryLang 每個版本的變更。格式參考 [Keep a Changelog](https://keepachangelog.com/zh-TW/1.1.0/)，版本號遵循 [語意化版本](https://semver.org/lang/zh-TW/)。版本號寫在 `apps/web/package.json`，設定頁的「關於」會顯示。

## [1.1.0] - 2026-12-19

### 新增

- 書櫃每本書的「⋮」選單加入「資訊」，顯示簡介、作者、出版日期、語言、單字數、來源、閱讀進度和上次閱讀時間
- 書櫃可以切換排序：「出版時間」（預設）或「上次閱讀」，選擇會記住
- `story.json` 新增選填的 `published` 欄位（`YYYY`、`YYYY-MM` 或 `YYYY-MM-DD`）；格式不對只會警告
- 程式碼區塊依標明的語言上色，配色跟著 ayu 主題；上色程式只在讀到程式碼時才載入
- 設定頁的「關於」加入 GitHub 連結
- 以 MIT 授權釋出

### 變更

- 版本與建置時間從「更新」區塊移到「關於」區塊

## [1.0.0] - 2026-12-19

第一個正式版本。

### 新增

- 讀 Markdown、EPUB、純文字故事，依 `story.json` 把指定的詞換成目標語言單字；點單字看單字卡（讀音、詞性、意思、例句、其他意思），可以朗讀
- 翻頁與捲動兩種閱讀方式、章節目錄、「顯示原文」開關
- 自動記住讀到哪一段，書櫃顯示閱讀百分比；讀完顯示結束頁，可以封存
- 書櫃與封存分頁；內建故事可以下載到裝置離線閱讀
- 匯入故事資料夾、備份與還原設定和進度
- 可安裝的 PWA：離線使用、記住關閉前的頁面、設定頁檢查更新
- ayu Light／Mirage／Dark 主題，手機版字級
- 下架的書自動清除這台裝置上的相關資料

[1.1.0]: https://github.com/mirumodapon/story-lang/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/mirumodapon/story-lang/releases/tag/v1.0.0
