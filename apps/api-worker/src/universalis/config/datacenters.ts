/**
 * FFXIV Datacenter Configuration
 *
 * Valid datacenter and world names for request validation.
 * This whitelist prevents requests with invalid datacenter values
 * from reaching the upstream Universalis API.
 *
 * SECURITY: Whitelisting prevents cache pollution and reduces attack surface.
 *
 * @module config/datacenters
 */

/**
 * Valid FFXIV datacenters (as of Patch 7.x / Dawntrail)
 *
 * Universalis API accepts datacenter names case-insensitively.
 * This set uses lowercase for consistent comparison.
 */
export const VALID_DATACENTERS = new Set([
  // Japan
  'elemental',
  'gaia',
  'mana',
  'meteor',
  // North America
  'aether',
  'crystal',
  'dynamis',
  'primal',
  // Europe
  'chaos',
  'light',
  // Oceania
  'materia',
]);

/**
 * Valid FFXIV worlds (servers)
 *
 * Universalis API also accepts world names instead of datacenter names.
 * This set allows querying by specific world.
 */
export const VALID_WORLDS = new Set([
  // Japan - Elemental
  'aegis',
  'atomos',
  'carbuncle',
  'garuda',
  'gungnir',
  'kujata',
  'tonberry',
  'typhon',
  // Japan - Gaia
  'alexander',
  'bahamut',
  'durandal',
  'fenrir',
  'ifrit',
  'ridill',
  'tiamat',
  'ultima',
  // Japan - Mana
  'anima',
  'asura',
  'chocobo',
  'hades',
  'ixion',
  'masamune',
  'pandaemonium',
  'titan',
  // Japan - Meteor
  'belias',
  'mandragora',
  'ramuh',
  'shinryu',
  'unicorn',
  'valefor',
  'yojimbo',
  'zeromus',
  // NA - Aether
  'adamantoise',
  'cactuar',
  'faerie',
  'gilgamesh',
  'jenova',
  'midgardsormr',
  'sargatanas',
  'siren',
  // NA - Crystal
  'balmung',
  'brynhildr',
  'coeurl',
  'diabolos',
  'goblin',
  'malboro',
  'mateus',
  'zalera',
  // NA - Dynamis
  'cuchulainn',
  'golem',
  'halicarnassus',
  'kraken',
  'maduin',
  'marilith',
  'rafflesia',
  'seraph',
  // NA - Primal
  'behemoth',
  'excalibur',
  'exodus',
  'famfrit',
  'hyperion',
  'lamia',
  'leviathan',
  'ultros',
  // EU - Chaos
  'cerberus',
  'louisoix',
  'moogle',
  'omega',
  'phantom',
  'ragnarok',
  'sagittarius',
  'spriggan',
  // EU - Light
  'alpha',
  'lich',
  'odin',
  'phoenix',
  'raiden',
  'shiva',
  'twintania',
  'zodiark',
  // Oceania - Materia
  'bismarck',
  'ravana',
  'sephirot',
  'sophia',
  'zurvan',
]);

/**
 * Check if a datacenter/world name is valid
 *
 * @param name - Datacenter or world name (case-insensitive)
 * @returns true if valid, false otherwise
 */
export function isValidDatacenterOrWorld(name: string): boolean {
  const lower = name.toLowerCase();
  return VALID_DATACENTERS.has(lower) || VALID_WORLDS.has(lower);
}

function directoryEntryName(entry: unknown): string | undefined {
  const name = (entry as { name?: unknown } | null)?.name;
  return typeof name === 'string' && name.trim().length > 0 ? name : undefined;
}

/** Both Universalis directories are arrays of named entries with extra metadata. */
export function isUpstreamDirectory(directory: unknown): boolean {
  return Array.isArray(directory) && directory.every((entry) => directoryEntryName(entry) !== undefined);
}

/**
 * Check a name against one live Universalis directory.
 *
 * BUG-029 (2026-07-18 audit): the static whitelist above is only a fast path
 * and inevitably goes stale when Square Enix adds datacenters/worlds. When it
 * misses, the aggregated route falls back to this check against the upstream
 * lists (which this proxy already caches for 24 h), so new worlds work
 * without a code change. Names unknown to both layers are still rejected.
 *
 * @param name - Datacenter or world name (case-insensitive)
 * @param directory - Parsed /data-centers or /worlds payload (array of { name })
 * @returns true for a match, false for a definite miss, undefined for invalid data
 */
export function isNameInUpstreamList(name: string, directory: unknown): boolean | undefined {
  if (!Array.isArray(directory)) return undefined;

  const lower = name.toLowerCase();
  let malformed = false;
  for (const entry of directory) {
    const entryName = directoryEntryName(entry);
    if (entryName === undefined) {
      malformed = true;
    } else if (entryName.toLowerCase() === lower) {
      return true;
    }
  }
  return malformed ? undefined : false;
}
