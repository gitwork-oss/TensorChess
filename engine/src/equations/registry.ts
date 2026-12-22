import type { Equation, EquationContext, EquationResult } from "./types.ts";

export class EquationRegistry {
  private readonly byId = new Map<string, Equation>();

  register(equation: Equation): this {
    if (this.byId.has(equation.id)) {
      throw new Error(`Equation already registered: ${equation.id}`);
    }
    this.byId.set(equation.id, equation);
    return this;
  }

  registerAll(equations: Equation[]): this {
    for (const equation of equations) {
      this.register(equation);
    }
    return this;
  }

  get(id: string): Equation {
    const equation = this.byId.get(id);
    if (!equation) {
      throw new Error(`Unknown equation: ${id}`);
    }
    return equation;
  }

  evaluate(id: string, ctx: EquationContext): EquationResult {
    return this.get(id).evaluate(ctx);
  }

  ids(): string[] {
    return [...this.byId.keys()].sort();
  }
}
