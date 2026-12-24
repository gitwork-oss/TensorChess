const PRESSED_CLASS = "is-pressed";

type PressSession = {
  target: HTMLElement;
  pointerId: number | null;
  key: string | null;
};

function isDisabledControl(target: HTMLElement): boolean {
  if (target instanceof HTMLButtonElement && target.disabled) {
    return true;
  }
  return target.getAttribute("aria-disabled") === "true";
}

export function pressableFromEventTarget(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) {
    return null;
  }
  const target = node.closest("button, a.icon-btn");
  if (!(target instanceof HTMLElement) || isDisabledControl(target)) {
    return null;
  }
  return target;
}

function setPressed(target: HTMLElement | null, pressed: boolean): void {
  if (!target) {
    return;
  }
  target.classList.toggle(PRESSED_CLASS, pressed);
}

export function bindButtonPress(root: Document | HTMLElement = document): () => void {
  let session: PressSession | null = null;

  const clear = (): void => {
    if (!session) {
      return;
    }
    setPressed(session.target, false);
    session = null;
  };

  const syncPointerPresence = (event: PointerEvent): void => {
    if (!session || session.pointerId === null || event.pointerId !== session.pointerId) {
      return;
    }
    if (!session.target.isConnected) {
      clear();
      return;
    }
    const hit =
      typeof document.elementFromPoint === "function"
        ? document.elementFromPoint(event.clientX, event.clientY)
        : event.target;
    const over = pressableFromEventTarget(hit ?? event.target);
    setPressed(session.target, over === session.target);
  };

  const onPointerDown = (event: Event): void => {
    if (!(event instanceof PointerEvent) || event.button !== 0) {
      return;
    }
    const target = pressableFromEventTarget(event.target);
    if (!target) {
      return;
    }
    clear();
    session = { target, pointerId: event.pointerId, key: null };
    setPressed(target, true);
  };

  const onPointerUp = (event: Event): void => {
    if (!(event instanceof PointerEvent) || !session || session.pointerId === null) {
      return;
    }
    if (event.pointerId !== session.pointerId) {
      return;
    }
    clear();
  };

  const onKeyDown = (event: Event): void => {
    if (!(event instanceof KeyboardEvent) || event.repeat) {
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    const target = pressableFromEventTarget(event.target);
    if (!target) {
      return;
    }
    clear();
    session = { target, pointerId: null, key: event.key };
    setPressed(target, true);
  };

  const onKeyUp = (event: Event): void => {
    if (!(event instanceof KeyboardEvent) || !session || session.key === null) {
      return;
    }
    if (event.key !== session.key) {
      return;
    }
    clear();
  };

  const onBlur = (): void => {
    clear();
  };

  root.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("pointermove", syncPointerPresence);
  window.addEventListener("pointerover", syncPointerPresence);
  root.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  return () => {
    clear();
    root.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("pointermove", syncPointerPresence);
    window.removeEventListener("pointerover", syncPointerPresence);
    root.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
  };
}
