export const LANGS = ["en", "ko", "ja"] as const;
export type Lang = (typeof LANGS)[number];

/** Each language's own name, as shown in the language setting. */
export const LANG_NAMES: Record<Lang, string> = { en: "English", ko: "한국어", ja: "日本語" };

type Vars = Record<string, string | number>;
export type Message = string | ((vars: Vars) => string);

/**
 * App messages in all three languages. TypeScript requires every key in every
 * language, so a missing translation is a type error.
 */
export function defineMessages<const K extends string>(
  messages: { en: Record<K, Message> } & { [L in Exclude<Lang, "en">]: Record<K, Message> },
): Record<Lang, Record<K, Message>> {
  return messages;
}

export function render(message: Message, vars: Vars = {}): string {
  return typeof message === "function"
    ? message(vars)
    : message.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** superpos's own strings. */
export const builtinMessages = defineMessages({
  en: {
    saving: "Saving…",
    saved: "Saved {time}",
    notSavedRules: "Not saved: the value doesn't meet the rules above",
    couldNotSave: "Couldn't save: {reason}",
    retry: "Retry",
    yes: "Yes",
    no: "No",
    dismiss: "Dismiss",
    clearFilters: "Clear filters",
    showMore: "Show {count} more ({left} left)",
    showingOf: "Showing {loaded} of {total}",
    allShown: "All {total} shown",
    loadMoreHint: "Space at the end of the list · hold {alt} and scroll to keep loading",
    ruleMet: "Met",
    ruleNotMet: "Not met",
    sortAscending: "Sorted ascending",
    sortDescending: "Sorted descending",
    sortBy: "Sort by {column}",
    settings: "Settings",
    signOut: "Sign out",
    theme: "Theme",
    themeDark: "Dark",
    themeLight: "Light",
    themeSystem: "System",
    language: "Language",
    timeZone: "Time zone",
    timeZoneBrowser: "Browser ({zone})",
    search: "Search",
    noMatches: "No matches for “{query}”.",
    searchCount: "{count} options. Type to search",
    loading: "Loading",
    moreLeft: "More to the left",
    moreRight: "More to the right",
    dateFormatRule: "yyyy-mm-dd",
    from: "From",
    to: "To",
    navigation: "Main",
    account: "Account",
    skipToContent: "Skip to content",
    profile: "Profile",
  },
  ko: {
    saving: "저장 중…",
    saved: "{time}에 저장됨",
    notSavedRules: "저장 안 됨: 위 조건을 충족하지 않습니다",
    couldNotSave: "저장하지 못했습니다: {reason}",
    retry: "다시 시도",
    yes: "예",
    no: "아니요",
    dismiss: "닫기",
    clearFilters: "필터 지우기",
    showMore: "{count}개 더 보기 ({left}개 남음)",
    showingOf: "{total}개 중 {loaded}개 표시",
    allShown: "{total}개 모두 표시",
    loadMoreHint: "목록 끝에서 Space · {alt} 키를 누른 채 스크롤하면 계속 불러옵니다",
    ruleMet: "충족",
    ruleNotMet: "미충족",
    sortAscending: "오름차순 정렬됨",
    sortDescending: "내림차순 정렬됨",
    sortBy: "{column} 기준 정렬",
    settings: "설정",
    signOut: "로그아웃",
    theme: "테마",
    themeDark: "다크",
    themeLight: "라이트",
    themeSystem: "시스템",
    language: "언어",
    timeZone: "시간대",
    timeZoneBrowser: "브라우저 ({zone})",
    search: "검색",
    noMatches: "“{query}”와 일치하는 항목이 없습니다.",
    searchCount: "{count}개 항목. 입력하여 검색",
    loading: "불러오는 중",
    moreLeft: "왼쪽에 더 있음",
    moreRight: "오른쪽에 더 있음",
    dateFormatRule: "yyyy-mm-dd",
    from: "시작",
    to: "종료",
    navigation: "메인",
    account: "계정",
    skipToContent: "본문으로 건너뛰기",
    profile: "프로필",
  },
  ja: {
    saving: "保存中…",
    saved: "{time}に保存済み",
    notSavedRules: "未保存：上記の条件を満たしていません",
    couldNotSave: "保存できませんでした：{reason}",
    retry: "再試行",
    yes: "はい",
    no: "いいえ",
    dismiss: "閉じる",
    clearFilters: "フィルターをクリア",
    showMore: "さらに{count}件表示（残り{left}件）",
    showingOf: "{total}件中{loaded}件を表示",
    allShown: "全{total}件を表示",
    loadMoreHint: "リストの最後でSpace · {alt}を押しながらスクロールで読み込み続けます",
    ruleMet: "達成",
    ruleNotMet: "未達成",
    sortAscending: "昇順で並べ替え済み",
    sortDescending: "降順で並べ替え済み",
    sortBy: "{column}で並べ替え",
    settings: "設定",
    signOut: "ログアウト",
    theme: "テーマ",
    themeDark: "ダーク",
    themeLight: "ライト",
    themeSystem: "システム",
    language: "言語",
    timeZone: "タイムゾーン",
    timeZoneBrowser: "ブラウザ（{zone}）",
    search: "検索",
    noMatches: "「{query}」に一致する項目はありません。",
    searchCount: "{count}件。入力して検索",
    loading: "読み込み中",
    moreLeft: "左にさらにあります",
    moreRight: "右にさらにあります",
    dateFormatRule: "yyyy-mm-dd",
    from: "開始",
    to: "終了",
    navigation: "メイン",
    account: "アカウント",
    skipToContent: "本文へスキップ",
    profile: "プロフィール",
  },
});

export type BuiltinKey = keyof (typeof builtinMessages)["en"];

/** The language-suggestion toast is written in the language it offers. */
export const LANGUAGE_SUGGESTION: Record<Exclude<Lang, "en">, { offer: string; dismiss: string }> = {
  ko: { offer: "한국어로 보기", dismiss: "닫기" },
  ja: { offer: "日本語で表示", dismiss: "閉じる" },
};
