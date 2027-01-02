import { describe, expect, it } from 'vitest';
import { CARACTERES, repliqueDe, type Moment } from './caracteres';

const noms = Object.keys(CARACTERES) as (keyof typeof CARACTERES)[];
const moments: Moment[] = ['approche', 'touche', 'insiste', 'bravo', 'oups', 'reveil'];

describe('caracteres', () => {
  it('gives each character lines nobody else says, short enough for a bubble', () => {
    const toutes = noms.flatMap((nom) => moments.flatMap((moment) => [...CARACTERES[nom].repliques[moment]]));
    expect(new Set(toutes).size).toBe(toutes.length);
    for (const replique of toutes) expect(replique.length).toBeLessThanOrEqual(52);
  });
  it('never repeats the same line twice in a row', () => {
    for (const nom of noms)
      for (const moment of moments)
        for (const avant of CARACTERES[nom].repliques[moment])
          for (const r of [0, 0.5, 0.999]) {
            const suite = repliqueDe(nom, moment, avant, () => r);
            expect(suite).toBeTruthy();
            expect(suite).not.toBe(avant);
          }
  });
});
