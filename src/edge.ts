import { css } from 'lit'

// Translate a whole-pixel box to avoid layout rounding of negative half-pixel insets.
export const centeredEdge = css`
  --half: calc(var(--gl-border-classic) / 2);
  inset: 0 calc(-1 * var(--gl-border-classic)) calc(-1 * var(--gl-border-classic)) 0;
  transform: translate(calc(-1 * var(--half)), calc(-1 * var(--half)));
  border: var(--gl-border-classic) solid var(--gl-auxiliary);
  border-radius: calc(var(--gl-radius-control) + var(--half));
`
