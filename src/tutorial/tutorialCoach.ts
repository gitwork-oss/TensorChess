import type { TutorialController } from "./controller.ts";

export type TutorialCoachNodes = {
  root: HTMLElement;
  progress: HTMLElement;
  title: HTMLElement;
  body: HTMLElement;
  continueButton: HTMLButtonElement;
  exitButton: HTMLButtonElement;
  playCpuButton: HTMLButtonElement;
};

export function setTutorialCoachVisible(root: HTMLElement, visible: boolean): void {
  root.hidden = !visible;
}

export function paintTutorialCoach(
  nodes: TutorialCoachNodes,
  controller: TutorialController,
  read: (key: string, values?: Record<string, string | number>) => string,
): void {
  const step = controller.currentStep();
  const { index, total } = controller.progress();
  nodes.progress.textContent = read("tutorial.progress", { current: index, total });
  nodes.title.textContent = read(step.titleKey);
  nodes.body.textContent = read(step.bodyKey);
  nodes.exitButton.textContent = read("tutorial.exit");
  const finish = step.kind === "finish";
  nodes.playCpuButton.hidden = !finish;
  nodes.playCpuButton.textContent = read("tutorial.playCpu");
  if (finish) {
    nodes.continueButton.hidden = false;
    nodes.continueButton.textContent = read("tutorial.returnLobby");
    return;
  }
  nodes.continueButton.hidden = !controller.allowsContinue();
  nodes.continueButton.textContent = read("tutorial.continue");
}