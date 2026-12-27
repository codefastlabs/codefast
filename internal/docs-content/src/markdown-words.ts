/** What a page's Markdown says beside the page's own words, in each language. */

/**
 * The fixed words of the Markdown a site serves, in one language.
 */
export interface MarkdownWords {
  /** Names the API reference a page links. */
  readonly api: string;
  readonly categories: string;
  readonly chain: { readonly fault: string; readonly picked: string };
  /** Heads the list of a site's pages. */
  readonly pages: string;
  readonly parts: { readonly renders: string; readonly write: string };
  /** How to change the choice of analytics, cut around the two names in it: this page, and the control of every site. */
  readonly privacyChoices: readonly [before: string, page: string, between: string, control: string, after: string];
  readonly props: {
    readonly default: string;
    readonly description: string;
    readonly prop: string;
    readonly required: string;
    readonly type: string;
    /** When only some sides of a union take a prop: another prop has one of `values`. */
    readonly when: (prop: string, values: ReadonlyArray<string>) => string;
  };
  readonly storedItems: {
    readonly lasts: string;
    readonly name: string;
    readonly purpose: string;
    readonly where: string;
  };
}

const WORDS: Readonly<Record<string, MarkdownWords>> = {
  en: {
    api: "API reference",
    categories: "Components, by category",
    chain: { fault: "at fault: ", picked: "picked: " },
    pages: "Pages",
    parts: { renders: "It renders for you: ", write: "You write: " },
    privacyChoices: [
      "Allow or stop analytics with the switch on ",
      "this page",
      ", or from ",
      "Privacy choices",
      " in the footer of every site. Analytics helps decide which docs to improve first.",
    ],
    props: {
      default: "Default",
      description: "Description",
      prop: "Prop",
      required: "required",
      type: "Type",
      when: (prop, values) => `when ${prop} is ${values.join(" or ")}`,
    },
    storedItems: { lasts: "Lasts", name: "Name", purpose: "Purpose", where: "Where" },
  },
  vi: {
    api: "Tra cứu API",
    categories: "Component, theo nhóm",
    chain: { fault: "có lỗi: ", picked: "được chọn: " },
    pages: "Các trang",
    parts: { renders: "Component tự dựng: ", write: "Bạn viết: " },
    privacyChoices: [
      "Bật hoặc tắt phân tích bằng công tắc trên ",
      "trang này",
      ", hoặc từ ",
      "Lựa chọn quyền riêng tư",
      " ở chân trang của mọi site. Phân tích giúp chúng tôi chọn tài liệu nào cần cải thiện trước.",
    ],
    props: {
      default: "Mặc định",
      description: "Mô tả",
      prop: "Prop",
      required: "bắt buộc",
      type: "Kiểu",
      when: (prop, values) => `khi ${prop} là ${values.join(" hoặc ")}`,
    },
    storedItems: { lasts: "Thời hạn", name: "Tên", purpose: "Mục đích", where: "Nơi lưu" },
  },
};

/**
 * The fixed words of a page's Markdown in its language.
 *
 * @throws When the words of that language are not written yet.
 */
export function markdownWords(language: string): MarkdownWords {
  const words = Object.hasOwn(WORDS, language) ? WORDS[language] : undefined;

  if (words === undefined) {
    throw new Error(`docs-content has no words for Markdown in "${language}"`);
  }

  return words;
}
