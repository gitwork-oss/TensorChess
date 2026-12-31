import { describe, expect, it } from "vitest";
import html from "../../index.html?raw";
import { KOFI_SUPPORT_URL } from "../support.ts";

describe("document meta", () => {
  it("links support and source in the top bar", () => {
    expect(html).toContain('id="kofi-link"');
    expect(html).toContain('id="kofi-label"');
    expect(html).toContain(KOFI_SUPPORT_URL);
    expect(html).toContain('id="github-link"');
    expect(html).toContain("https://github.com/gitwork-oss/TensorChess");
  });

  it("places VS CPU beside Consult the oracle", () => {
    expect(html).toContain('id="start-sim"');
    expect(html).toContain('id="start-cpu"');
    expect(html.indexOf('id="start-cpu"')).toBeGreaterThan(html.indexOf('id="start-sim"'));
    expect(html).toContain('id="cpu-picker"');
    expect(html).toContain('id="cpu-difficulty-title"');
    expect(html).toContain('id="cpu-diff-easy"');
    expect(html).toContain('data-cpu-difficulty="hardPlus"');
  });

  it("opens How it works from the top bar", () => {
    expect(html).toContain('id="how-link"');
    expect(html).toContain('id="how-icon"');
    expect(html).toContain('id="how-it-works"');
    expect(html).toContain("How it works");
  });

  it("puts language and the Gitwork.dev copyright in the footer", () => {
    expect(html).toContain('class="site-footer"');
    expect(html).toContain('id="language-switcher"');
    expect(html).toContain('id="gitwork-copyright"');
    expect(html).toContain('id="play-count"');
    expect(html).toContain("https://gitwork.dev");
    expect(html).toContain("© Gitwork.dev");
    expect(html.indexOf('id="language-switcher"')).toBeGreaterThan(html.indexOf('class="site-footer"'));
    expect(html.indexOf('id="language-switcher"')).toBeGreaterThan(html.indexOf("</header>"));
  });

  it("exposes Product Hunt and privacy in the footer", () => {
    expect(html).toContain('id="product-hunt-link"');
    expect(html).toContain("https://www.producthunt.com/products/tensorchess");
    expect(html).toContain('id="privacy-link"');
    expect(html).toContain('id="privacy-policy"');
  });

  it("does not ship the Tendts recording", () => {
    expect(html).not.toContain("tendts-cosmic-swimmer");
    expect(html).not.toContain("Tendts");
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
