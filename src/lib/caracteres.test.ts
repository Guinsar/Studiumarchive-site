import { describe, expect, it } from 'vitest';
import { CARACTERES, repliqueDe, SCENES, type Moment } from './caracteres';
import { ATTITUDES, miroir, plierBras, type Point } from './poses';

const noms = Object.keys(CARACTERES) as (keyof typeof CARACTERES)[];
const moments: Moment[] = ['approche', 'touche', 'insiste', 'reveil', ...SCENES];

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
  it('gives each character its own way of reacting', () => {
    for (const nom of noms) for (const pose of Object.values(CARACTERES[nom].reactions)) expect(ATTITUDES[pose]).toBeDefined();
    // Au plus deux personnages partagent un même geste pour une même scène.
    for (const scene of SCENES) expect(new Set(noms.map((nom) => CARACTERES[nom].reactions[scene])).size).toBeGreaterThanOrEqual(4);
  });
  it('brings the hand exactly where the pose asks', () => {
    const main = ([x, y]: Point) => {
      const { epaule, coude, allonge } = plierBras([x, y]);
      const rad = (angle: number) => (angle * Math.PI) / 180;
      const l = 26 * allonge;
      return [74 - l * (Math.sin(rad(epaule)) + Math.sin(rad(epaule + coude))), 160 + l * (Math.cos(rad(epaule)) + Math.cos(rad(epaule + coude)))];
    };
    for (const attitude of Object.values(ATTITUDES) as { g?: Point; d?: Point }[])
      for (const cible of [attitude.g, attitude.d && miroir(attitude.d)]) {
        if (!cible) continue;
        const [x, y] = main(cible);
        expect(x).toBeCloseTo(cible[0], 0);
        expect(y).toBeCloseTo(cible[1], 0);
      }
  });
});
