/** Lemniscate of Gerono from Life-2: breath x = sin θ, chew y = sin θ cos θ. */
export function infinityPoint(theta: number): { x: number; y: number } {
  return {
    x: Math.sin(theta),
    y: Math.sin(theta) * Math.cos(theta),
  };
}

export function infinityResidual(theta: number): number {
  const { x, y } = infinityPoint(theta);
  return x ** 4 - (x ** 2 - y ** 2);
}
