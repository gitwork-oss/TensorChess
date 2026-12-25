/** Product slug on Product Hunt. */
export const PRODUCT_HUNT_SLUG = "tensorchess";

/**
 * Featured-badge post id from the Product Hunt maker embed snippet.
 * https://www.producthunt.com/products/tensorchess
 */
export const PRODUCT_HUNT_POST_ID = "1379863";

export const PRODUCT_HUNT_PAGE_URL = `https://www.producthunt.com/products/${PRODUCT_HUNT_SLUG}?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-${PRODUCT_HUNT_SLUG}`;

export function productHuntBadgeImageUrl(theme: "dark" | "light" = "dark"): string {
  if (!PRODUCT_HUNT_POST_ID) {
    throw new Error("PRODUCT_HUNT_POST_ID is not set");
  }
  return `https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=${PRODUCT_HUNT_POST_ID}&theme=${theme}`;
}