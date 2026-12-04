/**
 * Tập hợp các ngôn ngữ và từ điển dùng cho giao diện.
 */
import en from "./locales/en.js";
import vi from "./locales/vi.js";
import zh from "./locales/zh.js";
import ja from "./locales/ja.js";

export const supportedLanguages = [
  { code: "en", label: "English", nativeLabel: "English", locale: "en-US" },
  {
    code: "vi",
    label: "Vietnamese",
    nativeLabel: "Tiếng Việt",
    locale: "vi-VN",
  },
  { code: "zh", label: "Chinese", nativeLabel: "中文", locale: "zh-CN" },
  { code: "ja", label: "Japanese", nativeLabel: "日本語", locale: "ja-JP" },
];
export const translations = { en, vi, zh, ja };
