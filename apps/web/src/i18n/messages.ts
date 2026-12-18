import type { PartOfSpeech } from "@ai-story/story-schema";

export const MESSAGES = {
  appName: "故事混讀",
  "nav.library": "書櫃",
  "nav.settings": "設定",
  "nav.contents": "目錄",
  "nav.closeContents": "關閉目錄",
  "library.demo": "她把 {word} 放進口袋，一路走回家。",
  "library.demoHint": "把滑鼠移到單字上，或點一下，看看它的意思。",
  "library.demoHintTouch": "點一下單字，看看它的意思。",
  "library.demoOriginal": "月亮",
  "library.demoMeaning": "月亮；夜空中繞著地球轉的天體",
  "library.demoExample": "The moon is round tonight.",
  "library.demoExampleTranslation": "今晚的月亮是圓的。",
  "library.languages": "{source}故事，學{target}",
  "library.wordCount": "{count} 個單字",
  "library.notStarted": "還沒開始",
  "library.reading": "讀到第 {chapter} 章",
  "library.finished": "讀完了",
  "library.empty":
    "還沒有故事。把故事資料夾放進專案的 stories/，重新建置網站；或到設定頁匯入一個故事資料夾。",
  "library.imported": "匯入",
  "reader.loading": "正在打開故事……",
  "reader.notFound": "找不到這本故事。它可能已經被刪除，回書櫃看看。",
  "reader.loadFailed": "無法讀取這本故事：{reason}",
  "reader.emptyStory": "這本故事沒有內容。檢查原文檔案是否正確。",
  "reader.untitledChapter": "第 {number} 章",
  "reader.previous": "上一章",
  "reader.next": "下一章",
  "reader.toWordList": "單字整理",
  "reader.backToLibrary": "回到書櫃",
  "reader.progress": "第 {current} 章，共 {total} 章",
  "word.original": "原文",
  "word.examples": "例句",
  "word.note": "補充",
  "word.speak": "朗讀 {word}",
  "word.close": "關閉",
  "words.title": "單字整理",
  "words.intro": "這本故事裡出現了 {count} 個單字。",
  "words.none": "這本故事目前沒有被抽換的單字。到設定頁開啟一些單字再回來。",
  "words.hideMeanings": "遮住意思",
  "words.reveal": "顯示意思",
  "words.occurrences": "{count} 次",
  "words.firstSeen": "第一次出現在：{chapter}",
  "words.notes": "學習筆記",
  "words.restart": "從頭再讀一次",
  "update.available": "有新版本。",
  "update.reload": "更新",
  "update.dismiss": "稍後",
  "update.offlineReady": "已經可以離線閱讀。",
} as const;

export type MessageKey = keyof typeof MESSAGES;

export const PART_OF_SPEECH_LABELS: Readonly<Record<PartOfSpeech, string>> = {
  noun: "名詞",
  verb: "動詞",
  adjective: "形容詞",
  adverb: "副詞",
  pronoun: "代名詞",
  preposition: "介系詞",
  conjunction: "連接詞",
  interjection: "感嘆詞",
  phrase: "片語",
  other: "其他",
};

export function t(key: MessageKey, params: Readonly<Record<string, string | number>> = {}): string {
  return MESSAGES[key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    name in params ? String(params[name]) : placeholder,
  );
}
