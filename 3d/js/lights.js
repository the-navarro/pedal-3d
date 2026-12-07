/** Semáforo de cada cruzamento i (ciclo de 44 s). Carros e bicicletas seguem a mesma luz; pedestres atravessam quando está vermelho. */
export const CYCLE = 44, STOP = 9.6;
/** só cada terceiro cruzamento tem semáforo; os outros são livres (com faixa de pedestre) */
export const hasSig = i => (((i % 3) + 3) % 3) === 0;
export function sig(i, t) {
  if (!hasSig(i)) return { car: 'g', ped: 'r', p: 0, cyc: 0 };
  const p = (((t + i * 13) % CYCLE) + CYCLE) % CYCLE;
  const car = p < 24 ? 'g' : p < 27 ? 'y' : 'r';
  const ped = p >= 29 && p < 39 ? 'g' : p >= 39 && p < 42 ? 'f' : 'r';
  return { car, ped, p, cyc: Math.floor((t + i * 13) / CYCLE) };
}
