import {
  fearEquation,
  hateEquation,
  jealousyEquation,
  loveEquation,
  loyaltyEquation,
  respectEquation,
} from "./affect.ts";
import { EquationRegistry } from "./registry.ts";

export function createDefaultRegistry(): EquationRegistry {
  return new EquationRegistry().registerAll([
    loveEquation,
    hateEquation,
    loyaltyEquation,
    jealousyEquation,
    respectEquation,
    fearEquation,
  ]);
}
