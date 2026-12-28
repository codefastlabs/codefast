import { askedWords, holdsWords, textsHoldWords } from "#search/query-words";

describe("askedWords", () => {
  it("asks the English index only for the words typed without marks", () => {
    expect(askedWords("Vòng đời scope", "en")).toBe("scope");
    expect(askedWords("vòng đời", "en")).toBe("");
    expect(askedWords("Vòng đời scope", "vi")).toBe("Vòng đời scope");
  });

  it("asks it for no word that Vietnamese writes without marks, beside one that has them", () => {
    for (const query of ["phạm vi", "so sánh", "an toàn", "cho phép", "Theo dõi", "in kết quả", "trang chủ"]) {
      expect(askedWords(query, "en")).toBe("");
    }

    expect(askedWords("cho mỗi request", "en")).toBe("request");
  });

  it("asks it for an English word that no Vietnamese one looks like, however short", () => {
    expect(askedWords("hàm get", "en")).toBe("get");
    expect(askedWords("hàm main là gì", "en")).toBe("main");
    expect(askedWords("gói tv", "en")).toBe("tv");
  });

  it("asks no index for a sign that stands alone", () => {
    expect(askedWords("bật / tắt", "en")).toBe("");
    expect(askedWords("bật / tắt", "vi")).toBe("bật tắt");
    expect(askedWords("scope - @codefast/di", "en")).toBe("scope @codefast/di");
  });

  it("asks both indexes for every word of a query without marks", () => {
    for (const query of ["run in a scope", "pham vi"]) {
      expect(askedWords(query, "en")).toBe(query);
      expect(askedWords(query, "vi")).toBe(query);
    }
  });
});

describe("holdsWords", () => {
  type WordForms = Parameters<typeof holdsWords>[2];

  /** Whether a page whose words a query matched holds the query: an English page and reader, unless a test says so. */
  function holds(query: string, matched: ReadonlyArray<string>, forms: Partial<WordForms> = {}): boolean {
    return holdsWords(matched, query, { known: new Set(), reader: "en", written: "en", ...forms });
  }

  it("leaves out a page that has only the first letters of a word", () => {
    expect(holds("banana", ["be", "b"])).toBe(false);
    expect(holds("di", ["d"])).toBe(false);
    expect(holds("openAccount", ["open"])).toBe(false);
    expect(holds("theme", ["them"])).toBe(false);
  });

  it("asks a page for every word", () => {
    expect(holds("test bed", ["test"])).toBe(false);
    expect(holds("test bed", ["tests", "bed"])).toBe(true);
  });

  it("finds a word on its own, inside a longer one or between signs", () => {
    expect(holds("di", ["di"])).toBe(true);
    expect(holds("contai", ["container"])).toBe(true);
    expect(holds("named", ["container.whenNamed("])).toBe(true);
    expect(holds("@codefast/di", ['"@codefast/di";'])).toBe(true);
    expect(holds("per-request", ["perRequest"])).toBe(true);
  });

  it("finds a word that ends another way where the index has it in any form", () => {
    expect(holds("disposing", ["disposed."])).toBe(false);
    expect(holds("disposing", ["disposed."], { known: new Set(["disposing"]) })).toBe(true);
  });

  it("asks a Vietnamese page for the whole of a word, which never changes its ending", () => {
    expect(holds("thuộc", ["thử"], { known: new Set(["thuộc"]), written: "vi" })).toBe(false);
  });

  it("finds a Vietnamese word typed with its marks, without them, or in part", () => {
    for (const query of ["đường dẫn", "duong dan", "Đường D", "đườ"]) {
      expect(holds(query, ["đường", "dẫn,"], { reader: "vi", written: "vi" })).toBe(true);
    }
  });

  it("asks an English page for the whole of a word that may be Vietnamese without its marks", () => {
    const words = { known: new Set(["pham", "vi", "in", "ra", "lop", "run"]), reader: "vi" } as const;

    expect(holds("pham vi", ["phase", "via"], words)).toBe(false);
    expect(holds("in ra", ["in", "trace"], words)).toBe(false);
    expect(holds("lop", ["developer"], words)).toBe(false);
    expect(holds("run", ["running"], words)).toBe(false);
    expect(holds("run", ["running"])).toBe(true);
  });

  it("finds that whole word between signs and inside a line of code", () => {
    expect(holds("run", ["`run()`,"], { reader: "vi" })).toBe(true);
    expect(holds("get", ["container.get(Token)"], { reader: "vi" })).toBe(true);
  });

  it("finds any other English word for a reader of Vietnamese as on an English page", () => {
    expect(holds("contai", ["container"], { reader: "vi" })).toBe(true);
    expect(holds("disposing", ["disposed."], { known: new Set(["disposing"]), reader: "vi" })).toBe(true);
  });
});

describe("textsHoldWords", () => {
  const alertDialog = ["Alert Dialog", "Asks before something is lost.", "AlertDialogAction"];

  it("finds a name however its words are joined, and in any order", () => {
    for (const query of ["alert dialog", "alert-dialog", "AlertDialogAction", "dialog alert", " Alert  Dialog "]) {
      expect(textsHoldWords(alertDialog, query)).toBe(true);
    }
  });

  it("asks for every word, in one text or another", () => {
    expect(textsHoldWords(alertDialog, "dialog lost")).toBe(true);
    expect(textsHoldWords(alertDialog, "dialog menu")).toBe(false);
  });

  it("reads a word typed without its marks, and one that is not finished", () => {
    expect(textsHoldWords(["Phạm vi đầu tiên"], "pham dau")).toBe(true);
    expect(textsHoldWords(alertDialog, "ale dia")).toBe(true);
  });

  it("finds everything for no query, and only what has them for signs alone", () => {
    expect(textsHoldWords(alertDialog, "  ")).toBe(true);
    expect(textsHoldWords(alertDialog, "@")).toBe(false);
    expect(textsHoldWords(["@codefast/ui"], "@")).toBe(true);
  });
});
