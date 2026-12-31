/* eslint-env jest */
import { ALL_THEMES_BY_ID as READER_THEMES_BY_ID } from "@theme/reader/__fixtures__/allThemes";
import { contrastRatio, AA_CONTRAST } from "@theme/reader/contrast";
import { light as lightColors, dark as darkColors } from "@theme/semanticColors";
import { loadHTML } from "./index";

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

const SHABAD = [
  {
    id: "1",
    sequence: 1,
    header: 0,
    gurmukhi: "siq nwmu",
    gurmukhiUni: "ਸਤਿ ਨਾਮੁ",
    translit: "sat naam",
    englishTranslations: "Truth is the Name",
    punjabiTranslations: "ਸਤਿ ਨਾਮੁ",
    spanishTranslations: "La Verdad es el Nombre",
  },
  {
    id: "2",
    sequence: 2,
    header: 0,
    gurmukhi: "gur pRswid",
    gurmukhiUni: "ਗੁਰ ਪ੍ਰਸਾਦਿ",
    translit: "gur prasaad",
    englishTranslations: "By the Guru's Grace",
    punjabiTranslations: "ਗੁਰ ਪ੍ਰਸਾਦਿ",
    spanishTranslations: "Por la gracia del Guru",
  },
];

const renderHtml = (theme = READER_THEMES_BY_ID.light) =>
  loadHTML(SHABAD, true, "SMALL", "GurbaniAkharTrue", true, true, true, theme, false);

const cssRule = (html, selector) => {
  const standaloneRule = html.indexOf(`${selector} {`);
  const start = standaloneRule === -1 ? html.indexOf(selector) : standaloneRule;
  expect(start).not.toBe(-1);
  const openingBrace = html.indexOf("{", start);
  const end = html.indexOf("}", openingBrace);
  return html.slice(start, end + 1);
};

describe("Reader editorial hierarchy styles", () => {
  const html = renderHtml();

  it("improves Gurmukhi rasterization and Laga Matra line spacing", () => {
    expect(html).toContain("text-rendering: optimizeLegibility;");
    expect(html).toContain("-webkit-font-smoothing: antialiased;");
    expect(cssRule(html, ".gurmukhi")).toContain("line-height: 1.62;");
  });

  it("separates Gurbani pangtis after a companion layer", () => {
    expect(html).toContain(
      '.content-item[data-type="translation"] + .content-item[data-type="gurmukhi"]'
    );
    expect(html).toContain(
      '.content-item[data-type="transliteration"] + .content-item[data-type="gurmukhi"]'
    );
    expect(
      cssRule(html, '.content-item[data-type="translation"] + .content-item[data-type="gurmukhi"]')
    ).toContain("margin-top: 0.72em;");
    expect(html).toContain("class='text-item has-companion-before'");
  });

  it("styles Latin companion lines and keeps Punjabi Gurmukhi upright", () => {
    const transliteration = cssRule(html, '.content-item[data-type="transliteration"]');
    expect(transliteration).toContain("line-height: 1.45;");
    expect(transliteration).toContain("opacity: 0.82;");
    expect(transliteration).toContain("padding-top: 0.08em;");
    expect(transliteration).toContain("padding-bottom: 0.16em;");

    const latinTranslation = cssRule(html, '.content-item.translation[data-type="translation"]');
    expect(latinTranslation).toContain("font-size: calc(var(--fs) * 0.86) !important;");
    expect(latinTranslation).toContain("line-height: 1.5;");
    expect(latinTranslation).toContain("font-style: italic;");

    const punjabiTranslation = cssRule(html, '.content-item.gurmukhi[data-type="translation"]');
    expect(punjabiTranslation).toContain("font-size: calc(var(--fs) * 0.88) !important;");
    expect(punjabiTranslation).toContain("line-height: 1.58;");
    expect(punjabiTranslation).toContain("font-style: normal;");
    expect(html).toContain('class="content-item gurmukhi left" data-type="translation"');
    expect(html).toContain('class="content-item translation left" data-type="translation"');
  });

  it("scopes left editorial border and center inset to matching translations", () => {
    expect(cssRule(html, '.content-item[data-type="translation"]')).toContain("opacity: 0.86;");

    const leftRule = cssRule(html, '.content-item.left[data-type="translation"]');
    expect(leftRule).toContain("border-left: 2px solid var(--gurbani-heading);");
    expect(leftRule).toContain(
      "border-left-color: color-mix(in srgb, var(--gurbani-heading) 55%, transparent);"
    );
    expect(leftRule).toContain("padding-left: 0.65em;");
    expect(leftRule).toContain("margin-left: 0.15em;");
    expect(leftRule).toContain("margin-top: 0.15em;");

    const stackedLeftRule = cssRule(
      html,
      '.content-item.left[data-type="translation"] + .content-item.left[data-type="translation"]'
    );
    expect(stackedLeftRule).toContain("margin-top: 0;");
    expect(stackedLeftRule).toContain("padding-top: 0.25em;");

    const centerRule = cssRule(html, '.content-item.center[data-type="translation"]');
    expect(centerRule).toContain("padding-left: 0.9em;");
    expect(centerRule).toContain("padding-right: 0.9em;");
    expect(centerRule).toContain("margin-top: 0.18em;");
    expect(centerRule).not.toContain("border-left");
  });

  it("keeps sync-scroll enlargement rules and excludes enlarged transliteration", () => {
    expect(cssRule(html, ".content-item.sync-enlarged")).toContain(
      "font-size: calc(var(--fs) * 1.25) !important;"
    );
    expect(cssRule(html, ".pline.sync-enlarged")).toContain("font-size: 125% !important;");
    expect(
      cssRule(html, '.content-item[data-type="transliteration"]:not(.sync-enlarged)')
    ).toContain("font-size: calc(var(--fs) * 0.84) !important;");
  });
});

describe("Light and Dark Reader translation color hierarchy", () => {
  [
    ["Light", READER_THEMES_BY_ID.light, lightColors],
    ["Dark", READER_THEMES_BY_ID.dark, darkColors],
  ].forEach(([mode, theme, colors]) => {
    it(`${mode} uses WCAG-legible secondary ink for translations`, () => {
      expect(theme.text.gurbani.color).toBe(colors.textPrimary);
      expect(theme.text.translation.color).toBe(colors.textSecondary);
      expect(theme.text.translation.color).not.toBe(theme.text.gurbani.color);
      expect(
        contrastRatio(theme.text.gurbani.color, theme.background.color)
      ).toBeGreaterThanOrEqual(AA_CONTRAST);
      expect(
        contrastRatio(theme.text.translation.color, theme.background.color)
      ).toBeGreaterThanOrEqual(AA_CONTRAST);
      expect(contrastRatio(theme.text.gurbani.color, theme.background.color)).toBeGreaterThan(
        contrastRatio(theme.text.translation.color, theme.background.color)
      );
      const html = renderHtml(theme);
      expect(html).toContain(`--gurbani: ${colors.textPrimary}`);
      expect(html).toContain(`--translation: ${colors.textSecondary}`);
    });
  });
});
