import { describe, expect, it } from "vitest";
import html from "../../index.html?raw";

describe("document meta", () => {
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
