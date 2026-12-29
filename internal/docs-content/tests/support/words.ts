import type { DocsLanguages } from "#language";
import type { DocsWords } from "#words";

function counter(words: ReadonlyArray<string>): DocsWords["countWord"] {
  return (count) => words[count] ?? String(count);
}

/** The words of a site in English. */
export const ENGLISH: DocsWords = {
  countWord: counter(["zero", "one", "two", "three"]),
  key: "Key",
  markdown: {
    api: "API reference",
    categories: "Components, by category",
    chain: { fault: "at fault: ", picked: "picked: " },
    packages: "Packages",
    pages: "Pages",
    parts: { renders: "It renders for you: ", write: "You write: " },
    privacyChoices: [
      "Allow or stop analytics with the switch on ",
      "this page",
      ", or from ",
      "Privacy choices",
      " in the footer.",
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
};

/** The words of its pages in a second language. */
export const VIETNAMESE: DocsWords = {
  countWord: counter(["không", "một", "hai", "ba"]),
  key: "Phím",
  markdown: {
    api: "Tra cứu API",
    categories: "Component, theo nhóm",
    chain: { fault: "có lỗi: ", picked: "được chọn: " },
    packages: "Các gói",
    pages: "Các trang",
    parts: { renders: "Component tự dựng: ", write: "Bạn viết: " },
    privacyChoices: ["Bật hoặc tắt phân tích trên ", "trang này", ", hoặc từ ", "Lựa chọn quyền riêng tư", "."],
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

/** The languages of a site in English alone. */
export const IN_ENGLISH: DocsLanguages = { en: { words: ENGLISH } };

/** The languages of a site that ships Vietnamese too. */
export const IN_BOTH: DocsLanguages = { ...IN_ENGLISH, vi: { words: VIETNAMESE } };
