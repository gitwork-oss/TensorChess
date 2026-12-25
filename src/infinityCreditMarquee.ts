export const INFINITY_CREDIT_MARQUEE_CLASS = "infinity-credit-marquee";

export function syncInfinityCreditMarquee(frame: HTMLElement, credit: HTMLElement): void {
  const overflow = credit.scrollWidth > frame.clientWidth;
  frame.classList.toggle("is-overflow", overflow);
  if (overflow) {
    const shift = credit.scrollWidth - frame.clientWidth;
    credit.style.setProperty("--credit-shift", `${-shift}px`);
    return;
  }
  credit.style.removeProperty("--credit-shift");
}