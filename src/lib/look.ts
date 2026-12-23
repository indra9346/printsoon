/** Card colours and pattern for the n-th card of a group, so neighbours never match. `group` shifts the start, as on printsoon.in. */
export const look = (i: number, group = 0) => `ps-card ps-p${((i + group) % 6) + 1} ps-pat${((i * 5 + group * 2 + 3) % 6) + 1}`;
