import { describe, expect, it } from "vitest";
import { PRODUCT_HUNT_PAGE_URL } from "../productHunt.ts";
import { paintProductHuntBadge } from "../productHuntBadge.ts";

describe("Product Hunt footer badge", () => {
  it("links to Product Hunt and shows the featured badge image", () => {
    const link = document.createElement("a");
    const image = document.createElement("img");
    const fallback = document.createElement("span");
    paintProductHuntBadge(
      { link, image, fallback },
      {
        alt: "TensorChess - 3D chess on a tetrahedron | Product Hunt",
        fallback: "TensorChess on Product Hunt",
      },
    );
    expect(link.href).toBe(PRODUCT_HUNT_PAGE_URL);
    expect(image.hidden).toBe(false);
    expect(fallback.hidden).toBe(true);
    expect(image.src).toContain("post_id=1379863");
    expect(image.alt).toBe("TensorChess - 3D chess on a tetrahedron | Product Hunt");
  });

  it("throws when copy is empty", () => {
    const link = document.createElement("a");
    const image = document.createElement("img");
    const fallback = document.createElement("span");
    expect(() =>
      paintProductHuntBadge({ link, image, fallback }, { alt: " ", fallback: "x" }),
    ).toThrow("Product Hunt badge alt is required");
  });
});