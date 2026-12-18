# 實作規範

所有程式碼、commit 和文件都必須遵守這份規範。規範本身的修改，也要走同樣的 Git 流程。

---

## 1. 語言

| 對象                             | 語言                                                           |
| -------------------------------- | -------------------------------------------------------------- |
| 識別字（變數、函式、型別、檔名） | 英文                                                           |
| 程式碼註解、JSDoc                | 英文                                                           |
| Commit 訊息、分支名稱            | 英文                                                           |
| 文件（`docs/`、README、ADR）     | 繁體中文                                                       |
| 給使用者看的介面文字             | 透過訊息表（`apps/web/src/messages.ts`）集中管理，預設繁體中文 |

> 若之後決定改用中文寫註解和 commit，只要修改這一節，從修改後的 commit 開始適用，舊的不需要回頭改。

---

## 2. 目錄與 Git 工作流程

### 2.1 目錄配置

```
/home/miru/ai-story/
├── main/                      # 主要 repo，永遠停在 main 分支
├── feat-web-reader/           # worktree（做完就刪）
└── fix-replacer-boundary/     # worktree（做完就刪）
```

- `main/` 是唯一的主要工作目錄，**只用來合併**，不在裡面直接改程式碼
- 每個功能、修正或文件改動，都在 `main/` 旁邊開一個 **worktree**
- worktree 目錄名稱 = 分支名稱把 `/` 換成 `-`
- `main/stories/` 不受 git 追蹤（只追蹤 `.gitkeep`），故事書直接放在 `main/stories/`

### 2.2 分支命名

```
<type>/<short-kebab-description>
```

`type` 與 commit 的 type 相同（見 3.2）。例如：

- `feat/web-reader`
- `fix/replacer-word-boundary`
- `docs/spec-and-conventions`
- `build/monorepo-tooling`

### 2.3 標準流程

```sh
# 1. 開 worktree 和分支（從最新的 main 開始）
cd /home/miru/ai-story/main
git worktree add -b feat/web-reader ../feat-web-reader

# 2. 在 worktree 裡開發，並在適當的時間點 commit
cd ../feat-web-reader
pnpm install
# ... 寫程式 ...
pnpm check
git add -A
git commit -m "feat(web): render chapters with vocabulary tokens"

# 3. 回到 main，用 no-ff 合併
cd /home/miru/ai-story/main
git merge --no-ff feat/web-reader \
  -m "feat(web): add story reader" \
  -m "Merges branch 'feat/web-reader'."

# 4. 刪除 worktree 和分支
git worktree remove ../feat-web-reader
git branch -d feat/web-reader
```

規則：

- **一律使用 `--no-ff`**，保留分支的形狀，讓 `git log --graph` 看得出每個功能的範圍
- 合併前，分支上的 `pnpm check` 必須通過
- 合併後**立刻**刪除 worktree 和分支，不留下過期的分支
- 刪分支用 `-d`，不用 `-D`；`-d` 失敗代表還沒合併，要先查清楚原因
- `main` 在開分支之後如果有新的 commit，先在分支上 `git rebase main` 再合併，保持歷史清楚。分支還沒合併、也沒有分享給別人，所以可以 rebase
- 禁止 `git push --force` 到 `main`

### 2.4 身分設定

只設定在 repo 層級（`main/.git/config`，所有 worktree 共用）：

```sh
git config user.name claude
git config user.email claude@miru.cc
```

- Commit **不加**任何 `Co-Authored-By` 或其他 trailer
- 不修改全域的 git 設定

---

## 3. Commit 規範

### 3.1 格式：Conventional Commits 1.0

```
<type>(<scope>): <subject>

<body>

<footer>
```

### 3.2 type

| type       | 用途                                    |
| ---------- | --------------------------------------- |
| `feat`     | 新功能                                  |
| `fix`      | 修 bug                                  |
| `refactor` | 不改變行為的重構                        |
| `perf`     | 效能改善                                |
| `test`     | 新增或修改測試（不動正式程式碼）        |
| `docs`     | 只改文件或註解                          |
| `build`    | 打包設定、依賴（vite、pnpm、tsconfig）  |
| `ci`       | CI 設定                                 |
| `style`    | 只改格式（通常由 oxfmt 處理，很少用到） |
| `chore`    | 其他雜事（`.gitignore`、repo 設定）     |
| `revert`   | 還原先前的 commit                       |

### 3.3 scope

| scope          | 範圍                                                      |
| -------------- | --------------------------------------------------------- |
| `story-schema` | `packages/story-schema`：故事設定檔與文件結構的型別、驗證 |
| `story-parser` | `packages/story-parser`：`.md`、`.epub` 解析              |
| `replacer`     | `packages/replacer`：抽換詞引擎                           |
| `web`          | `apps/web`：PWA 閱讀網站                                  |
| `repo`         | 根目錄設定、跨多個套件的改動                              |
| `deps`         | 依賴更新                                                  |

- 只動 `docs/` 時可以省略 scope：`docs: add ADR for story config format`
- 一個 commit 動到兩個以上的套件，代表它可能該拆開；真的無法拆的話，用 `repo`

### 3.4 subject

- 英文祈使句、小寫開頭、不加句號：`add`，不是 `added` 或 `adds`
- 50 個字元以內，最多 72

### 3.5 body

- 與 subject 之間空一行，每行 72 字元換行
- 寫**為什麼**要改，以及 diff 看不出來的取捨；**不要**逐行描述 diff 的內容
- 一眼就看得懂的小改動可以省略 body

### 3.6 footer

- 破壞相容性的改動：`BREAKING CHANGE: <說明>`，並在 type 後面加 `!`，例如 `feat(story-schema)!: ...`
- 對應的需求、設計或 ADR：`Refs: spec §4.2`、`Refs: design §3`、`Refs: ADR-0002`
- **禁止** `Co-Authored-By` 等署名 trailer

### 3.7 原子性

- 一個 commit 只做一件事。重構和行為改動要分開成不同 commit
- **每個 commit 都必須通過 `pnpm check`**，這樣以後才能用 `git bisect`
- 適當的 commit 時間點：一個能獨立說明的步驟完成、而且測試通過的時候。例如「加入型別定義」、「實作比對邏輯」、「補上測試」各自一個 commit

### 3.8 合併 commit

`--no-ff` 產生的合併 commit 一樣遵守 Conventional Commits：

- subject 是**整個分支的總結**，type 和 scope 取分支的主要內容
- body 第一行寫 `Merges branch '<branch>'.`，接著可以條列分支內的重點

```
feat(replacer): implement vocabulary replacement

Merges branch 'feat/replacer'.

- longest-match-first scanning over text nodes
- word boundaries only for scripts that use spaces
- usage summary for the end-of-story word list
```

### 3.9 範例

```
fix(replacer): keep latin words from matching inside longer words

"cat" matched inside "category" because boundaries were only checked
on the left side. Check both edges, but skip the check for Han and
kana, which are written without spaces.

Refs: spec §4.3
```

---

## 4. 品質關卡

### 4.1 指令

| 指令                          | 內容                                         |
| ----------------------------- | -------------------------------------------- |
| `pnpm fmt` / `pnpm fmt:check` | oxfmt                                        |
| `pnpm lint` / `pnpm lint:fix` | oxlint                                       |
| `pnpm typecheck`              | `tsc -b`                                     |
| `pnpm test`                   | vitest                                       |
| `pnpm build`                  | vite build（`apps/web`）                     |
| `pnpm check`                  | 依序執行 fmt:check → lint → typecheck → test |

### 4.2 執行時機

- **不設定任何 git hook**，品質檢查以手動執行為準
- 每次 commit 前執行 `pnpm check`，確認通過才 commit（見 3.7）
- 合併回 `main` 前，在分支上再執行一次 `pnpm check` 和 `pnpm build`
- Commit 訊息的格式和「不加 `Co-Authored-By`」由撰寫者自行確認

### 4.3 CI（GitHub Actions）

`.github/workflows/ci.yml` 在每次推送和 pull request 時執行：

| job              | 步驟                                                           |
| ---------------- | -------------------------------------------------------------- |
| Check and build  | `pnpm install --frozen-lockfile` → `pnpm check` → `pnpm build` |
| Scan for secrets | gitleaks 掃描完整歷史                                          |

- CI 上的 `stories/` 是空的，建置出來的網站沒有內建故事；這是預期行為
- repo 若放在組織帳號下，gitleaks 需要在 secrets 設定 `GITLEAKS_LICENSE`；個人帳號不需要

---

## 5. 命名與檔案

| 對象             | 規則                                   | 例子                                  |
| ---------------- | -------------------------------------- | ------------------------------------- |
| 檔名、目錄       | kebab-case                             | `word-card.tsx`                       |
| React 元件       | PascalCase，檔名仍用 kebab-case        | `word-card.tsx` 匯出 `WordCard`       |
| 型別、介面、類別 | PascalCase，介面不加 `I` 前綴          | `StoryConfig`                         |
| 函式、變數、屬性 | camelCase                              | `storyId`                             |
| 模組層級的常數   | UPPER_SNAKE_CASE                       | `HIDE_DELAY_MS`                       |
| 布林值           | `is` / `has` / `should` / `can` 開頭   | `isEnabled`                           |
| 非同步函式       | 不加 `Async` 後綴                      | `loadStory()`                         |
| 測試檔           | 放在套件的 `test/`，結構與 `src/` 對應 | `src/match.ts` → `test/match.test.ts` |
| 時間長度         | 加上單位後綴                           | `hideDelayMs`、`sizeBytes`            |

- 一個檔案一個主要概念；超過約 300 行就考慮拆分
- 縮寫當作一般單字處理：`storyId`、`HtmlConverter`，不寫成 `storyID`、`HTMLConverter`

---

## 6. 註解

### 6.1 原則：預設不寫註解

程式碼應該靠命名、型別和結構自己說明。想寫註解之前，先依序嘗試：

1. 改一個更清楚的名稱（變數、函式、型別）
2. 把一段邏輯抽成有名字的函式
3. 用型別表達限制（discriminated union、branded type、`readonly`）
4. 把魔術數字改成有名字、有單位的常數，例如 `HIDE_DELAY_MS`
5. 用測試名稱描述預期行為

以上都做不到，而且**少了這行註解，讀者會誤解或改錯**，才寫註解。

```ts
// ❌ restates the code
// skip disabled words
if (!entry.enabled) continue;

// ❌ a name would do the job
// wait before hiding so the pointer can reach the card
setTimeout(hide, 120);

// ✅ no comment needed
setTimeout(hide, HIDE_DELAY_MS);
```

### 6.2 允許寫註解的情況

只有以下情況可以寫，而且盡量一行寫完：

| 情況                                       | 例子                                                              |
| ------------------------------------------ | ----------------------------------------------------------------- |
| 外部系統的非直覺行為（瀏覽器、函式庫）     | `// Safari fires no pointerenter for taps, only click.`           |
| 從程式碼看不出來的不變條件或安全理由       | `// Never render source HTML directly; EPUB files are untrusted.` |
| 刻意不做某件事，而別人很可能會「順手補上」 | `// No case folding for CJK: it has no case.`                     |
| 指向 ADR，取代長篇說明                     | `// See ADR-0003.`                                                |

不符合上表的註解，在 code review 時一律刪除。

### 6.3 JSDoc

- **不要求**為 export 的 API 寫 JSDoc。型別和名稱就是文件
- 只有在**型別無法表達的契約**會影響呼叫端時才寫，例如「一定 resolve、絕不 reject」
- 不寫 `@param`、`@returns`，除非參數的意義無法從名稱和型別看出來

```ts
/** Always resolves; unreadable files are reported in `errors`, never thrown. */
importStoryFolder(files: File[]): Promise<ImportResult>
```

### 6.4 格式規定

| 項目               | 規定                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------- |
| TODO / FIXME       | 盡量不要留；必要時附上 issue 或里程碑：`// TODO(M2): support furigana`                        |
| lint 停用          | 必須寫原因：`// oxlint-disable-next-line no-explicit-any -- library doesn't export this type` |
| `@ts-expect-error` | 必須寫原因：`// @ts-expect-error -- upstream type is wrong`                                   |

### 6.5 禁止

- 描述程式碼「做了什麼」的註解
- 註解掉的程式碼（直接刪除，git 裡找得到）
- 引用 spec 或設計文件章節的註解（對照關係寫在 commit 的 `Refs:` footer）
- 檔案開頭的作者、日期、版權宣告
- 分隔線（`// =====`）、區塊標題註解（`// --- helpers ---`）
- 過期的註解。改程式碼時，相關註解要一起改或刪掉

---

## 7. 測試

- 使用 vitest，測試檔放在各套件的 `test/` 當中
- 測試名稱描述**行為**：`it('keeps latin words from matching inside longer words')`
- 結構：Arrange / Act / Assert，各段之間空一行
- **不使用 `vi.mock` 模擬模組**，改為注入假的依賴（例如 `MemoryStorage`、假的 `fetch`）
- 不依賴真實時間、網路或檔案系統（需要檔案系統的測試使用臨時目錄，測試結束後清除）
- 需要 DOM 的測試在該套件的 `vitest.config.ts` 設定 `environment: "happy-dom"`
- 測試中禁止 `.only`（由 lint 強制執行）

---

## 8. 依賴管理

- 依賴版本統一寫在 `pnpm-workspace.yaml` 的 `catalog:`，各套件的 `package.json` 使用 `"catalog:"` 引用
- 新增依賴前先確認：
  1. 瀏覽器 API、標準函式庫或現有的依賴能不能做到？
  2. 這個套件是否有人在維護、下載量如何、有沒有原生模組？
  3. 對 PWA 打包大小的影響是否合理（所有程式碼都會被預先快取）
- 新增依賴使用獨立的 commit：`build(deps): add fflate for epub unzipping`，body 說明為什麼需要
- `pnpm-lock.yaml` 一定要 commit

---

## 9. 機密

- 這是純前端專案，原則上沒有任何機密；若之後接入需要金鑰的服務，金鑰只由使用者在瀏覽器輸入，不進 repo
- 禁止 commit 任何 token、key、`.env`
- 只 commit 範本：`.env.example`
- commit 前檢查 `git diff --staged`，確認沒有機密；CI 中執行 gitleaks
- 若不小心 commit 了機密：**立刻撤銷該 token**，再處理 git 歷史。光是改寫歷史並不夠

---

## 10. 完成的定義（Definition of Done）

合併回 `main` 之前，逐項確認：

- [ ] 在 worktree 中開發，分支名稱符合 2.2
- [ ] 所有 commit 都符合第 3 節，而且沒有 `Co-Authored-By`
- [ ] `pnpm check` 通過
- [ ] 新增的行為有測試；修 bug 時有對應的回歸測試
- [ ] 沒有新增 6.2 以外的註解
- [ ] 沒有新增未說明原因的 lint 停用、`TODO` 或 `any`
- [ ] 用 `--no-ff` 合併，合併訊息符合 3.8
- [ ] 已刪除 worktree 和分支
