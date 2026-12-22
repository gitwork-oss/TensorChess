export type EquationContext = {
  t: number;
  params: Record<string, number>;
  events: Array<{ t: number; kind: string; value: number }>;
};

export type EquationResult = {
  value: number;
  extras?: Record<string, number>;
};

export type Equation = {
  id: string;
  title: string;
  formula: string;
  evaluate(ctx: EquationContext): EquationResult;
};

export function heaviside(x: number): number {
  return x >= 0 ? 1 : 0;
}

export function num(params: Record<string, number>, key: string, fallback: number): number {
  const value = params[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
