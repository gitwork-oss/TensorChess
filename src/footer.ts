export const GITWORK_HOME_URL = "https://gitwork.dev";

export function paintGitworkCopyright(
  link: HTMLAnchorElement,
  label: string,
  title: string,
): void {
  if (!label.trim()) {
    throw new Error("footer copyright is required");
  }
  if (!title.trim()) {
    throw new Error("footer copyright title is required");
  }
  link.href = GITWORK_HOME_URL;
  link.textContent = label;
  link.title = title;
  link.setAttribute("aria-label", title);
}
