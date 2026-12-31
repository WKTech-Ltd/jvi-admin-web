/** Graduations rondes et entières, de zéro jusqu'à couvrir `max`. */
export function scale(max: number): number[] {
  const target = Math.max(max, 1) / 4;
  const power = 10 ** Math.floor(Math.log10(target));
  const round = [1, 2, 5, 10].map((factor) => factor * power);
  // On ne compte pas des demi-récits.
  const step = Math.max(1, round.find((value) => value >= target) ?? target);
  const steps = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: steps + 1 }, (_, index) => index * step);
}
