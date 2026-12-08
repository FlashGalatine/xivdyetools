/**
 * The game's skin picker limits, per clan and gender: S and B bounds in percent.
 * Hue is never limited.
 *
 * Source: docs/research/2026-12-04-evercold-color-picker/2026-12-07-benchmark-findings.md,
 * section 3 ("The skin picker's limits"). Read from the benchmark executable
 * (built 2026-11-25, pre-release), so re-check against retail before trusting
 * these as final. The limits are a box in S and B; both ends are allowed.
 */
import type { Gender, SubRace } from '@xivdyetools/types';
import type { Hsb } from './hsb';

export interface SkinLimits {
  sMin: number;
  sMax: number;
  bMin: number;
  bMax: number;
}

type Race = 'Hyur' | 'Elezen' | 'Lalafell' | 'Miqote' | 'Roegadyn' | 'AuRa' | 'Hrothgar' | 'Viera';

/** S-Min, S-Max and B-Min are one value for the whole race. */
const RACE_LIMITS: Record<Race, { sMin: number; sMax: number; bMin: number }> = {
  Hyur: { sMin: 5, sMax: 57, bMin: 15 },
  Elezen: { sMin: 1, sMax: 63, bMin: 15 },
  Lalafell: { sMin: 5, sMax: 64, bMin: 15 },
  Miqote: { sMin: 1, sMax: 66, bMin: 15 },
  Roegadyn: { sMin: 3, sMax: 53, bMin: 15 },
  AuRa: { sMin: 1, sMax: 72, bMin: 15 },
  Hrothgar: { sMin: 0, sMax: 83, bMin: 9 },
  Viera: { sMin: 0, sMax: 53, bMin: 15 },
};

/** Per clan: its race, then B-Max for women and men. */
const CLAN_B_MAX: Record<SubRace, { race: Race; female: number; male: number }> = {
  Midlander: { race: 'Hyur', female: 93, male: 90 },
  Highlander: { race: 'Hyur', female: 93, male: 84 },
  Wildwood: { race: 'Elezen', female: 93, male: 93 },
  Duskwight: { race: 'Elezen', female: 97, male: 93 },
  Plainsfolk: { race: 'Lalafell', female: 89, male: 89 },
  Dunesfolk: { race: 'Lalafell', female: 89, male: 89 },
  SeekerOfTheSun: { race: 'Miqote', female: 93, male: 88 },
  KeeperOfTheMoon: { race: 'Miqote', female: 97, male: 93 },
  SeaWolf: { race: 'Roegadyn', female: 86, male: 86 },
  Hellsguard: { race: 'Roegadyn', female: 86, male: 86 },
  Raen: { race: 'AuRa', female: 89, male: 89 },
  Xaela: { race: 'AuRa', female: 89, male: 89 },
  Helions: { race: 'Hrothgar', female: 100, male: 100 },
  TheLost: { race: 'Hrothgar', female: 100, male: 100 },
  Rava: { race: 'Viera', female: 95, male: 95 },
  Veena: { race: 'Viera', female: 95, male: 95 },
};

export function skinLimitsFor(subrace: SubRace, gender: Gender): SkinLimits {
  const clan = CLAN_B_MAX[subrace];
  const race = RACE_LIMITS[clan.race];
  return {
    sMin: race.sMin,
    sMax: race.sMax,
    bMin: race.bMin,
    bMax: gender === 'Female' ? clan.female : clan.male,
  };
}

/** Whole-number box check on S and B, both ends allowed; hue is ignored. */
export function isInsideSkinLimits(hsb: Hsb, limits: SkinLimits): boolean {
  const s = Math.round(hsb.s);
  const b = Math.round(hsb.b);
  return s >= limits.sMin && s <= limits.sMax && b >= limits.bMin && b <= limits.bMax;
}
