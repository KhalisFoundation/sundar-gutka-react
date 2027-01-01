/* eslint-env jest */
import { ALL_THEMES_BY_ID as READER_THEMES_BY_ID } from "@theme/reader/__fixtures__/allThemes";
import { loadHTML, resolveTextAlign } from "./index";

jest.mock("react-native", () => ({
  Platform: { OS: "android", select: (options) => options.android },
  Image: { resolveAssetSource: (source) => ({ uri: `asset://${source}` }) },
}));

jest.mock("@common", () => ({
  constant: jest.requireActual("@common/constant").default,
  baseFontSize: jest.requireActual("@common/helpers").default,
  logError: jest.fn(),
  logMessage: jest.fn(),
}));

const SHABAD = {
  id: 1,
  header: 0,
  sequence: 1,
  sequences: [1],
  gurmukhi: "siq nwmu",
  gurmukhiUni: "ਸਤਿ ਨਾਮੁ",
  translit: "sat naam",
  englishTranslations: "Truth is the Name",
  punjabiTranslations: "ਸਤਿ ਨਾਮੁ",
  spanishTranslations: "La Verdad es el Nombre",
};

const renderLine = ({ alignment, header = 0, isLarivaar = false, paragraph = false }) => {
  const item = {
    ...SHABAD,
    header,
    gurmukhi: paragraph ? '<span class="pline" data-pseq="1">siq nwmu</span>' : SHABAD.gurmukhi,
    gurmukhiUni: paragraph
      ? '<span class="pline" data-pseq="1">ਸਤਿ ਨਾਮੁ</span>'
      : SHABAD.gurmukhiUni,
  };
  if (isLarivaar) {
    item.gurmukhi = item.gurmukhi.replace(/ /g, "&#8203;");
  }

  return loadHTML(
    [item],
    true,
    "SMALL",
    "GurbaniAkharTrue",
    true,
    true,
    true,
    READER_THEMES_BY_ID.light,
    isLarivaar,
    undefined,
    alignment
  );
};

describe("resolveTextAlign", () => {
  it("centers headings 1 and 2 for every alignment value", () => {
    [undefined, "INVALID", "LEFT", "CENTER", "RIGHT"].forEach((alignment) => {
      expect(resolveTextAlign(1, alignment)).toBe("center");
      expect(resolveTextAlign(2, alignment)).toBe("center");
    });
  });

  it("maps body values case-insensitively and falls back safely", () => {
    expect(resolveTextAlign(0, "LEFT")).toBe("left");
    expect(resolveTextAlign(0, "center")).toBe("center");
    expect(resolveTextAlign(0, "RIGHT")).toBe("right");
    expect(resolveTextAlign(0, undefined)).toBe("left");
    expect(resolveTextAlign(0, "INVALID")).toBe("left");
  });

  it("preserves right alignment for other header levels", () => {
    expect(resolveTextAlign(6, "CENTER")).toBe("right");
  });
});

describe("reader text alignment HTML matrix", () => {
  const alignments = ["LEFT", "CENTER", "RIGHT", undefined, "INVALID"];
  const headers = [0, 1, 2, 6];
  const modes = [
    { name: "standard Padched", isLarivaar: false, paragraph: false },
    { name: "Larivaar", isLarivaar: true, paragraph: false },
    { name: "Paragraph mode", isLarivaar: false, paragraph: true },
  ];

  alignments.forEach((alignment) => {
    headers.forEach((header) => {
      modes.forEach((mode) => {
        it(`${alignment || "omitted"} / header ${header} / ${mode.name}`, () => {
          const html = renderLine({ alignment, header, ...mode });
          const expected =
            header === 1 || header === 2
              ? "center"
              : header === 0
              ? ["LEFT", "CENTER", "RIGHT"].includes(alignment)
                ? alignment.toLowerCase()
                : "left"
              : "right";

          expect(html).toContain(`class="content-item gurmukhi ${expected}"`);
          expect(html).toContain(`class="content-item transliteration ${expected}"`);
          expect(html).toContain(`class="content-item translation ${expected}"`);
          expect(html).toContain(
            `class="content-item gurmukhi ${expected}" data-type="translation"`
          );
          if (mode.paragraph) {
            expect(html).toContain('<span class="pline" data-pseq="1">');
            expect(html).toContain("text-align: inherit;");
          }
        });
      });
    });
  });
});
