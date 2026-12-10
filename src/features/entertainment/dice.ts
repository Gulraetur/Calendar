export const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export function rollD6(): number {
  return Math.floor(Math.random() * 6) + 1;
}
