import { describe, expect, it } from 'vitest';
import { parseSetsText } from './parse';

const S = (n: number, reps: number, load: number | null) => Array.from({ length: n }, () => ({ reps, load }));
const L = (reps: number[], load: number | null) => reps.map((r) => ({ reps: r, load }));

describe('parseSetsText', () => {
  it.each([
    ['4x8 60', S(4, 8, 60)],
    ['4 x 8 à 60 kg', S(4, 8, 60)],
    ['4×8@60', S(4, 8, 60)],
    ['4X8 60kg', S(4, 8, 60)],
    ['4 séries de 8 à 60 kg', S(4, 8, 60)],
    ['Quatre séries de huit à soixante kilos', S(4, 8, 60)],
    ['4 séries de 8 à 62,5', S(4, 8, 62.5)],
    ['3 séries de 10 répétitions à 22 kg', S(3, 10, 22)],
    ['trois séries de douze à vingt-deux kilos', S(3, 12, 22)],
    ['4 sets de 8 a 60kg', S(4, 8, 60)],
    ['4 séries à 8 reps à 60', S(4, 8, 60)],
    ['4 fois 8 à 60', S(4, 8, 60)],
    ['3x10', S(3, 10, null)],
    ['Quatre séries de huit', S(4, 8, null)],
    ['60x8', S(1, 8, 60)],
    ['12 reps à 40', S(1, 12, 40)],
    ['4x6 +10', S(4, 6, 10)],
    ['4 séries de 6 lesté de 10', S(4, 6, 10)],
    ['4x6 avec 10 kg', S(4, 6, 10)],
    ['3 séries de 12 poids du corps', S(3, 12, 0)],
    ['62 virgule 5 kg 4x8', S(4, 8, 62.5)],
    ['4 séries de 8 à soixante-deux et demi', S(4, 8, 62.5)],
    ['4x8 soixante-dix', S(4, 8, 70)],
    ['4x8 soixante et onze', S(4, 8, 71)],
    ['4x8 quatre-vingt-dix', S(4, 8, 90)],
    ['2x10 cent', S(2, 10, 100)],
    ['une série de 15 à 20 kg', S(1, 15, 20)],
  ])('« %s »', (input, expected) => {
    expect(parseSetsText(input)).toEqual(expected);
  });

  it('liste de reps', () => {
    expect(parseSetsText('8 8 7 6 à 60')).toEqual(L([8, 8, 7, 6], 60));
    expect(parseSetsText('4 séries de 8, 8, 7 et 6 à 60 kg')).toEqual(L([8, 8, 7, 6], 60));
    expect(parseSetsText('8,8,7,6 60')).toEqual(L([8, 8, 7, 6], 60));
    expect(parseSetsText('huit huit sept six à soixante')).toEqual(L([8, 8, 7, 6], 60));
  });

  it('plusieurs groupes', () => {
    expect(parseSetsText('2x10 50 puis 2x8 60')).toEqual([...S(2, 10, 50), ...S(2, 8, 60)]);
    expect(parseSetsText('60x8, 62,5x6')).toEqual([
      { reps: 8, load: 60 },
      { reps: 6, load: 62.5 },
    ]);
    expect(parseSetsText('2x10 à 50 kg et 2x8 à 60 kg')).toEqual([...S(2, 10, 50), ...S(2, 8, 60)]);
  });

  it('refuse ce qui n’est pas compris', () => {
    expect(parseSetsText('')).toBeNull();
    expect(parseSetsText('bonjour')).toBeNull();
    expect(parseSetsText('60 kg')).toBeNull();
    expect(parseSetsText('4x0')).toBeNull();
  });
});
