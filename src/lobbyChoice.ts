const SELECTED_CLASS = "is-selected";

export function syncLobbyChoiceButton(button: HTMLButtonElement, pickerOpen: boolean): void {
  button.classList.toggle(SELECTED_CLASS, pickerOpen);
  button.setAttribute("aria-expanded", pickerOpen ? "true" : "false");
}
