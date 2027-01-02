import { rich } from "#messages/rich";
import type { BuildMessages, Messages } from "#messages/table";

/**
 * The shell's words in Vietnamese.
 *
 * @remarks
 * The names readers of code know in English keep it: component, preset, hook, prop, tab, demo.
 *
 * @since 0.0.4
 */
export const vi: Messages = {
  language: "vi",

  all: "Tất cả",
  and: " và ",
  countWord: (count) =>
    ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"][count] ?? String(count),
  // Written by hand: two versions of a browser's language data order the same Vietnamese day in two ways.
  day: (day, short = false) => {
    const [year, month, date] = day.split("-").map(Number);

    return short
      ? `${String(date)}/${String(month)}/${String(year)}`
      : `${String(date)} tháng ${String(month)} năm ${String(year)}`;
  },
  externalLink: "(mở site khác)",

  actions: {
    chatgpt: "Mở trong ChatGPT",
    claude: "Mở trong Claude",
    copied: "Đã sao chép",
    copiedStatus: "Đã sao chép trang dạng Markdown",
    copy: "Sao chép trang",
    failed: "Không sao chép được",
    failedStatus: "Không sao chép được trang",
    llms: "Site này cho công cụ AI",
    markdown: "Xem dạng Markdown",
    more: "Thêm thao tác với trang",
    prompt: (markdownUrl) => `Đọc ${markdownUrl} để tôi có thể hỏi về trang này.`,
  },

  anatomy: {
    parts: "Các phần",
    renders: "Component tự dựng",
    write: "Bạn viết",
  },

  appearance: {
    current: (name) => `Giao diện: ${name}`,
    names: { automatic: "Tự động", dark: "Tối", light: "Sáng" },
    saving: "Đang lưu giao diện",
    title: "Giao diện",
  },

  baseline: {
    andUp: (version) => `${version} trở lên`,
    license: { label: "Giấy phép", note: "Cho mọi gói, mỗi gói kèm một bản giấy phép." },
    node: {
      highest: "Mức cao nhất mà một gói đòi hỏi.",
      same: "Giống nhau ở mọi gói.",
    },
    react: {
      every: "Cho mọi gói.",
      lower: (names, version) => `; ${names} từ ${version}`,
      some: (names, lower) => `Cho ${names}${lower}. Các gói còn lại không cần React.`,
    },
    typescript: "Trình biên dịch dùng để build và kiểm tra các gói.",
    versions: {
      label: "Phiên bản",
      stable: "Mỗi gói đánh số phiên bản riêng.",
      zero: "Bản minor có thể phá vỡ tương thích; mỗi gói đánh số phiên bản riêng.",
    },
  },

  brand: {
    dark: "Tối",
    download: (file, picture) => `Tải về ${file}: ${picture}`,
    light: "Sáng",
    names: {
      avoid: "Không viết",
      caption: "Từng tên, tên đó chỉ gì và cách viết cần tránh",
      label: "Các tên",
      use: "Dùng cho",
      write: "Viết là",
    },
    pictures: {
      appIcon: {
        alt: "Biểu tượng ứng dụng",
        name: "Biểu tượng ứng dụng",
        note: "Hình vuông đầy đủ, để hệ thống tự bo góc.",
      },
      lockupHorizontal: { alt: "Biểu tượng đứng cạnh tên, trên nền sáng", name: "Nằm ngang, trên nền sáng" },
      lockupHorizontalDark: { alt: "Biểu tượng đứng cạnh tên, trên nền tối", name: "Nằm ngang, trên nền tối" },
      lockupStacked: { alt: "Biểu tượng nằm trên tên, trên nền sáng", name: "Xếp dọc, trên nền sáng" },
      lockupStackedDark: { alt: "Biểu tượng nằm trên tên, trên nền tối", name: "Xếp dọc, trên nền tối" },
      markDark: { alt: "Biểu tượng trên nền tối", name: "Trên nền tối" },
      markLight: { alt: "Biểu tượng trên nền sáng", name: "Trên nền sáng" },
      markOneInk: { alt: "Biểu tượng một màu", name: "Một màu", note: "Màu trắng trên nền màu, màu đen trên giấy." },
      size: {
        alt: "Biểu tượng cho cỡ nhỏ",
        name: "Không nhỏ hơn 16px",
        note: "Từ 32px trở xuống, hãy dùng biểu tượng cỡ nhỏ: các ô mờ đậm hơn nên vẫn thấy ô thứ tư. Tên giữ từ 14px trở lên.",
      },
      space: {
        alt: "Biểu tượng trên lưới, mỗi phía chừa trống bằng chiều rộng một ô",
        name: "Chừa trống một ô ở mỗi phía",
        note: "Biểu tượng rộng 64 đơn vị: lề 4, ô 24 với góc bo 6, khoảng cách 8.",
      },
    },
    role: "Vai trò",
    roles: {
      neutral50: "Màu mực trên nền tối",
      neutral900: "Màu mực trên nền sáng",
      sky400: "Ô chính trên nền tối",
      sky500: "Màu chủ đề",
      sky600: "Ô chính trên nền sáng",
    },
    smallest: (mark, word) => `biểu tượng ${mark}, tên ${word}`,
    token: "Token",
    tokens: "Token giao diện",
    tokensCaption: "Token giao diện, sáng và tối",
    uses: { black: "đen", onDark: "trên nền tối", onLight: "trên nền sáng", white: "trắng" },
  },

  buildingBlocks: {
    hooks: (count) => `${String(count)} hook`,
    more: (count) => ` và ${vi.countWord(count)} hook khác.`,
    primitives: (count) => `${String(count)} primitive`,
    style: (variant, merge) => `Tạo style cho phần tử của bạn như một component: \`${variant}\`, gộp qua \`${merge}\`.`,
    title: "Khối dựng",
    unstyled: (names) => `Phần hành vi chưa có style nằm dưới các component: ${names}.`,
    variants: (count) => `${String(count)} hàm biến thể`,
  },

  callout: {
    warning: "Cảnh báo: ",
  },

  chain: {
    fault: "Có lỗi: ",
    picked: "Được chọn: ",
  },

  code: {
    copied: "Đã sao chép",
    copiedStatus: "Đã sao chép vào bộ nhớ tạm",
    copy: "Sao chép mã",
    failed: "Không sao chép được",
    failedStatus: "Không sao chép được. Hãy chọn đoạn mã rồi tự sao chép.",
    scrolls: (name) => (name === undefined ? "Mã cuộn được" : `${name}, mã cuộn được`),
  },

  component: {
    install: "Cài đặt và thiết lập",
    parts: (count) => `${String(count)} phần`,
  },

  consent: {
    accept: "Chấp nhận",
    accepted: "Lượt xem trang được đếm trên mọi site codefastlabs.com.",
    change: (choices) => rich`Bạn đổi lại lúc nào cũng được, từ ${choices} ở chân trang.`,
    close: "Đóng",
    decline: "Từ chối",
    declined: "Lượt xem trang không được đếm trên site codefastlabs.com nào.",
    figure: "Banner xin phép, như khách truy cập nhìn thấy",
    policy: "Chính sách quyền riêng tư",
    question:
      "Chúng tôi đếm lượt xem trang bằng Google Analytics và Vercel Web Analytics. Việc đếm có chờ lựa chọn của bạn hay không tùy vào khu vực của bạn. Lựa chọn của bạn áp dụng cho mọi site codefastlabs.com.",
    title: "Lựa chọn quyền riêng tư",
  },

  example: {
    captured: (path) => rich`Ghi lại từ ${path} · mã thoát 0`,
    check: "dấu tích",
    clone: "bản sao của kho mã",
    code: "Mã",
    copyCommand: "Sao chép lệnh",
    copyOutput: "Sao chép đầu ra",
    cross: "dấu chéo",
    excerpt: (file) => rich`Một phần của ${file}`,
    files: (name) => `Các tệp của ví dụ ${name}`,
    output: "Đầu ra",
    outputScrolls: "Đầu ra ghi lại, cuộn được",
    runIn: (folder, clone) =>
      rich`Chạy trong ${folder} của một ${clone}, không cần cài đặt hay build gì. Lần đầu, npx hỏi để tải tsx.`,
    runScrolls: "Lệnh chạy, cuộn được",
    title: (number, group) => (group === undefined ? `Ví dụ ${number}` : `Ví dụ ${number} · ${group}`),
    walkthrough: "Bài giải thích đầy đủ trên GitHub",
  },

  filter: {
    clear: "Xóa bộ lọc",
    label: (title) => `Lọc ${title.toLowerCase()}`,
    next: "Hãy tìm trong mọi trang, hoặc xóa bộ lọc.",
    none: (noun, query) => `Không có ${noun} nào khớp “${query}”`,
    noun: (title) => {
      const name = title.toLowerCase();

      return [name, name];
    },
    placeholder: "Tiêu đề hoặc từ khóa",
    placeholderWithApis: "Tiêu đề hoặc API, như scoped",
    reads: "Bộ lọc đọc tiêu đề và tóm tắt.",
    readsApis: (noun) => `Bộ lọc đọc tiêu đề, tóm tắt và các API mà mỗi ${noun} nêu tên.`,
  },

  footer: {
    brand: "Thương hiệu",
    license: "Phát hành theo Giấy phép MIT.",
    privacy: "Quyền riêng tư",
    resources: "Tài nguyên",
    sponsor: "Tài trợ",
    tagline: "Các gói TypeScript mã nguồn mở của Codefast Labs.",
    thisPackage: "Gói này",
  },

  gallery: {
    categories: "Các nhóm",
    category: "Nhóm",
    every: (count) => `Tất cả ${String(count)} component`,
    explain: "Hãy kiểm tra chính tả, hoặc tìm trong mọi trang component.",
    filter: "Lọc component",
    lead: (count, category) =>
      `${String(count)} component${category === undefined ? "" : ` trong ${category}`}, từ A đến Z. Mỗi component có đường dẫn import và trang riêng.`,
    noun: "component",
    placeholder: "Tên, từ khóa hoặc export",
    showAll: (total) => `Hiện tất cả ${String(total)}`,
    showing: (shown, total, category) =>
      `Đang hiện ${String(shown)} trên ${String(total)}${category === undefined ? "" : ` trong ${category}`}.`,
  },

  header: {
    changelog: (version) => `Nhật ký thay đổi ${version} trên GitHub`,
    github: "Codefast trên GitHub",
    home: "Trang chủ codefastlabs",
    main: "Chính",
    sections: (site) => `Các mục của ${site}`,
  },

  hero: {
    programs: "Các cách viết",
  },

  install: {
    command: (manager) => `Lệnh cài bằng ${manager}`,
    commandFor: (name) => `Lệnh cài ${name}`,
    copy: "Sao chép lệnh cài",
    copyFor: (name) => `Sao chép lệnh cài ${name}`,
    managers: "Trình quản lý gói",
  },

  kinds: {
    explanation: { eyebrow: "Giải thích", short: "Giải thích" },
    "how-to": { eyebrow: "Hướng dẫn cách làm", short: "Cách làm" },
    tutorials: { eyebrow: "Bài hướng dẫn", short: "Bài hướng dẫn" },
  },

  languages: {
    current: (name, code) => `Ngôn ngữ: ${name}, ${code}`,
    title: "Ngôn ngữ",
    untranslated: "Chưa có bản dịch",
  },
  logo: {
    brand: "Tài nguyên thương hiệu",
    copied: "Đã sao chép",
    copiedStatus: { lockup: "Đã sao chép logo đầy đủ dạng SVG", mark: "Đã sao chép biểu tượng dạng SVG" },
    copy: { lockup: "Sao chép logo đầy đủ (SVG)", mark: "Sao chép biểu tượng (SVG)" },
    failed: "Không sao chép được",
    failedStatus: "Không sao chép được logo",
    menu: "Logo",
  },

  menu: {
    back: "Quay lại menu",
    close: "Đóng menu",
    title: "Menu",
  },

  nav: {
    all: (title) => `Tất cả ${title.toLowerCase()}`,
    allCommands: "Tất cả lệnh",
    allPresets: "Tất cả preset",
    apiOverview: "Tổng quan API",
    overlays: "Overlay",
    overview: (title) => `Tổng quan ${title.toLowerCase()}`,
    presets: "Preset",
    title: "Tài liệu",
  },

  notFound: {
    document: (site) => `Không tìm thấy trang — ${site}`,
    onHub: (site) => `${site} không có trang nào ở đây. Hãy tìm trong mọi gói, hoặc bắt đầu từ trang chủ.`,
    onSite: (site) =>
      `Tài liệu ${site} không có trang nào ở đây. Hãy tìm trong tài liệu, hoặc bắt đầu từ trang tổng quan.`,
    otherPackages: "Bạn tìm một gói khác?",
    packages: "Hoặc mở một gói",
    title: "Không có trang nào ở địa chỉ này",
  },

  packageGrid: {
    onGithub: "Gói trên GitHub",
    show: "Hiện các gói",
  },

  packages: {
    apps: "Ứng dụng",
    dau: "Bộ gõ tiếng Việt cho macOS",
    every: "Tất cả các gói",
    groups: { Analytics: "Phân tích", Architecture: "Kiến trúc", Interface: "Giao diện", Tooling: "Công cụ" },
    title: "Các gói",
  },

  page: {
    backToTop: "Lên đầu trang",
    breadcrumb: "Đường dẫn",
    home: "Trang chủ",
    concepts: "Khái niệm",
    edit: "Sửa trên GitHub",
    goHome: "Về trang chủ",
    goOverview: "Về trang tổng quan",
    loading: "Đang tải",
    next: "Tiếp",
    onGithub: "Trên GitHub",
    onThisPage: "Trên trang này",
    pager: "Chuyển trang",
    previous: "Trước",
    skip: "Chuyển đến nội dung",
    untranslated: {
      link: "Mở trang tiếng Anh",
      text: "Nội dung bên dưới là bản tiếng Anh.",
      title: "Trang này chưa có bản tiếng Việt",
    },
  },

  pageError: {
    lead: "Đã có lỗi khi mở trang. Hãy kiểm tra kết nối mạng rồi tải lại trang.",
    reload: "Tải lại trang",
    title: "Trang này chưa mở được",
  },

  preview: {
    code: "Mã",
    demo: (name) => `Demo ${name}`,
    preview: "Xem trước",
    views: (heading) => (heading === undefined ? "Các cách xem demo" : `Các cách xem demo ${heading}`),
  },

  privacyChoices: {
    allow: "Cho phép phân tích",
    applies: (domain) => `Áp dụng cho mọi site ${domain}.`,
    finding: "Đang tìm mặc định cho khu vực của bạn…",
    helps: "Giúp chúng tôi chọn tài liệu nào cần cải thiện trước.",
    status: (allowed, mode) => `${allowed ? "Bật" : "Tắt"} · mặc định cho khu vực của bạn: ${mode}`,
    title: "Lựa chọn của bạn",
  },

  promo: {
    type: "Bạn gõ",
    writes: (title) => rich`${title} viết`,
  },

  props: {
    caption: (component) => `Các prop của ${component} mà phần lớn trang cần đặt, theo từng phần`,
    default: "Mặc định",
    description: "Mô tả",
    label: (component) => `Prop của ${component}`,
    none: "Không có",
    prop: "Prop",
    required: "bắt buộc",
    type: "Kiểu",
    when: (prop, values) => `khi ${prop} là ${values.join(" hoặc ")}`,
  },

  reference: {
    api: "Tra cứu API",
    open: (tab) => `Mở mục ${tab}`,
    presets: "Tra cứu preset",
  },

  releases: {
    breaking: "Phá vỡ tương thích",
    changelog: "nhật ký thay đổi trên GitHub",
    intro: (day, names) => `Đợt mới nhất, ngày ${day}, gồm ${names}.`,
    latest: (day) => `Bản phát hành mới nhất · ${day}`,
    opens: "Mỗi phiên bản mở nhật ký thay đổi của gói đó trên GitHub.",
    untagged: "Chưa có tag",
  },

  requirements: {
    node: (version) => `Node.js ${version} trở lên`,
    peers: (names) => `${names} làm peer`,
    typescript: (version) => `TypeScript ${version} trở lên`,
  },

  search: {
    again: "Thử lại",
    close: "Đóng tìm kiếm",
    describe: "Gõ để tìm. Phím mũi tên đi qua các kết quả, Enter mở một kết quả, Escape đóng.",
    failed: "Không tải được chỉ mục tìm kiếm",
    failedHint: "Kiểm tra kết nối rồi thử lại. Mọi trang cũng có trong menu.",
    groups: { package: "Các gói", page: "Trang", section: "Mục trong trang" },
    hub: "Tìm trong mọi gói",
    keys: { close: "Đóng", move: "Di chuyển", open: "Mở", toggle: "Mở hoặc đóng" },
    loading: "Đang tải chỉ mục tìm kiếm",
    none: (query) => `Không có kết quả cho “${query}”`,
    results: (count) => `${String(count)} kết quả`,
    resultsList: "Kết quả",
    site: (site) => `Tìm trong tài liệu ${site}`,
    tryHub: "Hãy thử tên một gói hoặc từ khác.",
    trySite: "Hãy thử từ khác. Trang chưa có bản tiếng Việt chỉ tìm được bằng từ tiếng Anh.",
    ui: "Tìm component",
  },

  setup: {
    component: "2 · Import một component",
    styles: "1 · Import các style, theo thứ tự này",
  },

  specimen: {
    direction: "Hướng đọc",
    inPalette: (palette) => rich`, màu ${palette}`,
    palette: "Bảng màu",
    shows: (count, total) => {
      const word = vi.countWord(count);

      return `${word.charAt(0).toUpperCase()}${word.slice(1)} trên ${String(total)}`;
    },
  },

  storedItems: {
    caption: (domain) => `Những gì các site ${domain} lưu trong trình duyệt của bạn`,
    heads: { lasts: "Thời hạn", name: "Tên", purpose: "Mục đích", where: "Nơi lưu" },
    label: "Những gì các site lưu",
    lasts: {
      appearance: (days) => `${String(days)} ngày; bị xóa khi chọn Tự động`,
      days: (days) => `${String(days)} ngày`,
      fromChoice: (days) => `${String(days)} ngày kể từ lựa chọn của bạn`,
      untilCleared: "Đến khi bạn xóa",
      untilClosed: "Đến khi tab đóng lại",
    },
    optInRegions: "EU, Vương quốc Anh, Iceland, Liechtenstein, Na Uy và Việt Nam",
    places: { cookie: "Cookie", local: "Local storage", session: "Session storage" },
    purposes: {
      appearance: "Lựa chọn sáng hay tối của bạn, chung cho mọi site",
      consent: "Bạn có cho phép phân tích hay không, chung cho mọi site",
      packageManager: "Trình quản lý gói mà các tab cài đặt hiện",
      panels: "Kích thước các khung bạn đặt trong một ví dụ của ui",
      region: "Mặc định cho khu vực của bạn, tra một lần mỗi phiên",
      reissue: "Ghi lại rằng cookie đã được làm mới trong phiên này",
      scroll: "Bạn đã cuộn một trang tới đâu, để khi quay lại thì ở đúng chỗ đó",
      sidebar: "Bạn có để mở sidebar trong một ví dụ của ui hay không",
    },
  },

  table: {
    keys: "Bàn phím",
    scrolls: (label) => `${label}, cuộn ngang`,
    table: "Bảng",
  },

  tabs: {
    api: "API",
    commands: "Lệnh",
    components: "Component",
    examples: "Ví dụ",
    guides: "Hướng dẫn",
    overview: "Tổng quan",
    presets: "Preset",
  },
};

/**
 * What only the site build says or looks for in Vietnamese.
 *
 * @since 0.0.4
 */
export const viBuild: BuildMessages = {
  categories: "Component, theo nhóm",
  key: "Phím",
  pages: "Các trang",
  privacyChoices: [
    "Bật hoặc tắt phân tích bằng công tắc trên ",
    "trang này",
    ", hoặc từ ",
    " ở chân trang của mọi site. Phân tích giúp chúng tôi chọn tài liệu nào cần cải thiện trước.",
  ],
};
