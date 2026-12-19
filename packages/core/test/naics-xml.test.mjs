import { describe, expect, it } from "vitest";
import { sharedStringText } from "../scripts/naics-xml.mjs";

describe("NAICS shared-string extraction", () => {
  it("combines rich-text runs without copying XML markup", () => {
    expect(
      sharedStringText('<r><rPr><font name="A > B"/></rPr><t> Retail </t></r><r><t>Trade </t></r>'),
    ).toBe("Retail Trade");
  });

  it("decodes the supported XML entities exactly once", () => {
    expect(sharedStringText("<t>&amp; &lt; &gt; &quot; &apos; &#39;</t>")).toBe("& < > \" ' '");
    expect(sharedStringText("<t>&amp;lt; &amp;gt; &amp;quot; &amp;#39;</t>")).toBe("&lt; &gt; &quot; &#39;");
  });

  it("keeps escaped angle brackets as literal text", () => {
    expect(sharedStringText("<t>&lt;literal&gt; &amp;lt;tag&amp;gt;</t>")).toBe("<literal> &lt;tag&gt;");
  });

  it("preserves long text containing unrecognized entity markers", () => {
    const input = "&".repeat(100_000);
    expect(sharedStringText(`<t>${input}</t>`)).toBe(input);
  });
});
