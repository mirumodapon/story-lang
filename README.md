# StoryLang

用故事書學語言的網站。故事用母語寫成，其中一部分詞彙被換成要學的語言；滑鼠移到單字上（手機上點一下），就能看到意思、詞性和例句。讀完會進入結束頁，可以封存這本書或看單字整理。

- 純前端，沒有後端，部署成靜態網站
- PWA：可以安裝；在書櫃按「下載」的內建故事，以及匯入的故事，都能離線閱讀
- 原文支援 `.md`、`.epub`、`.txt`
- 預設像書一樣翻頁閱讀，也可以在設定頁改成捲動

規格見 [docs/spec.md](docs/spec.md)，視覺設計見 [docs/design.md](docs/design.md)，開發規範見 [docs/conventions.md](docs/conventions.md)。

## 開始使用

需要 Node.js 24 以上和 pnpm。

```sh
pnpm install
pnpm dev        # 開發伺服器
pnpm build      # 建置到 apps/web/dist
pnpm check      # 格式、lint、型別檢查、測試
```

## 加入故事

在 `stories/` 底下為每本故事建立一個資料夾，資料夾名稱就是故事的 id（小寫英文、數字和 `-`）：

```
stories/
  little-fox-moon/
    story.json        ← 設定檔
    story.md          ← 原文（也可以是 .epub 或 .txt）
    images/fox.svg    ← Markdown 引用的圖片
```

`story.json` 的最小範例：

```json
{
  "title": "小狐狸與月亮",
  "sourceLanguage": "zh-TW",
  "targetLanguage": "en",
  "source": "story.md",
  "vocabulary": [
    {
      "id": "moon",
      "match": ["月亮"],
      "target": "moon",
      "partOfSpeech": "noun",
      "meaning": "月亮",
      "reading": "/muːn/",
      "examples": [{ "text": "The moon is round tonight.", "translation": "今晚的月亮是圓的。" }]
    }
  ],
  "notes": ["英文名詞前面常加 the 或 a。"]
}
```

在 Markdown 裡單獨寫一行 `<!-- pagebreak -->`，翻頁模式就會從那裡開始新的一頁，適合一頁一段、一頁一張圖的小書；`.txt` 用換頁字元，`.epub` 用 CSS 的 `page-break-before: always`。

完整欄位見 [docs/spec.md §3.2](docs/spec.md)。想請 LLM 幫忙寫故事或產生設定檔，可以使用 [docs/llm-prompt.md](docs/llm-prompt.md) 的提示詞。

- `stories/` 不受 git 追蹤（只追蹤 `.gitkeep`），故事內容留在自己的電腦上
- 開發伺服器會監看 `stories/`，改了故事或設定檔會自動重新載入
- 設定檔有錯的資料夾會被跳過，建置時在終端機顯示原因

### 調整要抽換的詞

直接編輯 `story.json`：不想抽換的詞設 `"enabled": false`，或整個詞條刪掉。開發伺服器會自動重新載入。

### 不改專案也能讀新故事

在「設定」頁按「匯入故事資料夾」，選一個包含 `story.json` 和原文的資料夾。匯入的故事只存在那個瀏覽器的 IndexedDB 裡；用「下載備份」可以帶到別的瀏覽器還原。

## 在 worktree 中開發

worktree 裡的 `stories/` 只有 `.gitkeep`。用 `STORIES_DIR` 指向主 repo 的故事：

```sh
STORIES_DIR=/home/miru/ai-story/main/stories pnpm dev
```

## 部署

`pnpm build` 產生的 `apps/web/dist` 可以放到任何靜態網站主機。

- **子路徑**：網站不在網域根目錄時，用 `BASE_PATH` 指定，例如 GitHub Pages 的專案頁面：`BASE_PATH=/ai-story/ pnpm build`
- **不需要改寫規則**：網址用 hash 記錄頁面，例如 `/#/read/little-fox-moon/2`，任何靜態主機重新整理都不會 404。舊的 `/read/...` 形式連結打開時會自動轉成 hash 形式（主機仍需能回傳 `index.html` 才轉得到）

## 專案結構

```
apps/web               React + React Router + Vite 的 PWA
packages/story-schema  設定檔與文件結構的型別、驗證
packages/story-parser  .md / .epub / .txt → 文件結構
packages/replacer      在文件結構上套用抽換詞、統計單字使用
stories/               故事資料夾（不受 git 追蹤）
docs/                  規格、設計與開發規範
```

## 更新紀錄

見 [CHANGELOG.md](CHANGELOG.md)。

## 授權

[MIT](LICENSE) © 2026 Heloise Wu, Mirumo
