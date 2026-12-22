import { TUNING } from "../config/tuning.ts";
import type { Equation } from "./types.ts";
import { heaviside, num } from "./types.ts";

export const loveEquation: Equation = {
  id: "affect.love",
  title: "Love",
  formula: "L(t) = L0 * e^(-k*t) + Σ Si * H(t - ti)",
  evaluate(ctx) {
    const L0 = num(ctx.params, "L0", TUNING.love0);
    const k = num(ctx.params, "k", TUNING.loveDecay);
    let spikes = 0;
    for (const event of ctx.events) {
      if (event.kind !== "buy" && event.kind !== "payday" && event.kind !== "love_spike") {
        continue;
      }
      spikes += event.value * 0.05 * heaviside(ctx.t - event.t);
    }
    return { value: L0 * Math.exp(-k * ctx.t) + spikes };
  },
};

export const hateEquation: Equation = {
  id: "affect.hate",
  title: "Hate",
  formula: "H(t) = H0 + a*(1 - e^(-b*t)) + captures + rent",
  evaluate(ctx) {
    const H0 = num(ctx.params, "H0", TUNING.hate0);
    let spikes = 0;
    for (const event of ctx.events) {
      if (event.kind === "capture" || event.kind === "rent" || event.kind === "bankrupt") {
        spikes += event.value * heaviside(ctx.t - event.t);
      }
    }
    return { value: H0 + 12 * (1 - Math.exp(-0.12 * ctx.t)) + spikes };
  },
};

export const loyaltyEquation: Equation = {
  id: "affect.loyalty",
  title: "Loyalty",
  formula: "Y(t) = α*L(t) - β*H(t) + γ*m*log(1+t)",
  evaluate(ctx) {
    const L = num(ctx.params, "L", 0);
    const H = num(ctx.params, "H", 0);
    const M = TUNING.loyaltyInertia * Math.log(1 + Math.max(0, ctx.t));
    return { value: L - 0.6 * H + 8 * M, extras: { M } };
  },
};

export const jealousyEquation: Equation = {
  id: "affect.jealousy",
  title: "Jealousy",
  formula: "J(t) = δ * (L(t)*U(t)) / (T(t) + S(t))",
  evaluate(ctx) {
    const L = num(ctx.params, "L", 0);
    const U = num(ctx.params, "U", 1);
    const T = num(ctx.params, "T", 1);
    const S = num(ctx.params, "S", 1);
    const denom = T + S;
    return { value: denom === 0 ? 0 : (L * U) / denom };
  },
};

export const respectEquation: Equation = {
  id: "affect.respect",
  title: "Respect",
  formula: "R(t) = R0*e^(-λ B(t)) + apologies",
  evaluate(ctx) {
    const R0 = num(ctx.params, "R0", 70);
    let betrayal = 0;
    for (const event of ctx.events) {
      if (event.kind === "capture" || event.kind === "rent") {
        betrayal += event.value * heaviside(ctx.t - event.t);
      }
    }
    return { value: R0 * Math.exp(-0.04 * betrayal) };
  },
};

export const fearEquation: Equation = {
  id: "affect.fear",
  title: "Fear",
  formula: "F(t) = (V * U * I) / (C + ε)",
  evaluate(ctx) {
    const V = num(ctx.params, "V", 1);
    const U = num(ctx.params, "U", 1);
    const I = num(ctx.params, "I", 1);
    const C = num(ctx.params, "C", 1);
    return { value: (V * U * I) / (C + 1e-6) };
  },
};
