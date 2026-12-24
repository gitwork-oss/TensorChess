import { describe, expect, it } from "vitest";
import html from "../../index.html?raw";
import { KOFI_SUPPORT_URL } from "../support.ts";

describe("document meta", () => {
  it("links support and source in the top bar", () => {
    expect(html).toContain('id="kofi-link"');
    expect(html).toContain(KOFI_SUPPORT_URL);
    expect(html).toContain('id="github-link"');
    expect(html).toContain("https://github.com/gitwork-oss/TensorChess");
  });

  it("opens How it works from the top bar", () => {
    expect(html).toContain('id="how-link"');
    expect(html).toContain('id="how-icon"');
    expect(html).toContain('id="how-it-works"');
    expect(html).toContain("How it works");
  });

  it("uses the seal as favicon and Open Graph image", () => {
    expect(html).toContain('rel="icon" href="/favicon.ico"');
    expect(html).toContain('rel="apple-touch-icon" href="/apple-touch-icon.png"');
    expect(html).toContain(
      'property="og:image" content="https://gitwork-oss.github.io/TensorChess/og.png"',
    );
    expect(html).toContain(
      'name="twitter:image" content="https://gitwork-oss.github.io/TensorChess/og.png"',
    );
    expect(html).not.toContain("favicon.svg");
  });
});
