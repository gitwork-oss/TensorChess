import {
  PRODUCT_HUNT_PAGE_URL,
  PRODUCT_HUNT_POST_ID,
  productHuntBadgeImageUrl,
} from "./productHunt.ts";

export type ProductHuntBadgeNodes = {
  link: HTMLAnchorElement;
  image: HTMLImageElement;
  fallback: HTMLElement;
};

export function paintProductHuntBadge(
  nodes: ProductHuntBadgeNodes,
  copy: { alt: string; fallback: string },
): void {
  if (!copy.alt.trim()) {
    throw new Error("Product Hunt badge alt is required");
  }
  if (!copy.fallback.trim()) {
    throw new Error("Product Hunt badge fallback is required");
  }
  nodes.link.href = PRODUCT_HUNT_PAGE_URL;
  nodes.link.target = "_blank";
  nodes.link.rel = "noopener noreferrer";
  nodes.fallback.textContent = copy.fallback;
  if (!PRODUCT_HUNT_POST_ID) {
    nodes.image.hidden = true;
    nodes.fallback.hidden = false;
    nodes.link.setAttribute("aria-label", copy.fallback);
    return;
  }
  nodes.image.hidden = false;
  nodes.fallback.hidden = true;
  nodes.image.width = 250;
  nodes.image.height = 54;
  nodes.image.alt = copy.alt;
  nodes.image.onerror = () => {
    nodes.image.hidden = true;
    nodes.fallback.hidden = false;
    nodes.link.setAttribute("aria-label", copy.fallback);
  };
  nodes.image.src = productHuntBadgeImageUrl("dark");
  nodes.link.removeAttribute("aria-label");
}