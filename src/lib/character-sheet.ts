import type { Json } from "@/integrations/supabase/types";

export type AbilityKey = "str" | "dex" | "con" | "int" | "wis" | "cha";

export type SpellcastingAbility = "none" | "int" | "wis" | "cha";

export type ProficiencyTier = 0 | 1 | 2;

export type SkillKey =
  | "acrobacias"
  | "atletismo"
  | "conocimiento_arcano"
  | "engano"
  | "historia"
  | "interpretacion"
  | "intimidacion"
  | "investigacion"
  | "juego_de_manos"
  | "medicina"
  | "naturaleza"
  | "percepcion"
  | "perspicacia"
  | "persuasion"
  | "religion"
  | "sigilo"
  | "supervivencia"
  | "trato_con_animales";

export interface CharacterAttack {
  id: string;
  name: string;
  attackBonus: string;
  damage: string;
}

export interface CharacterSheetData {
  background: string;
  alignment: string;
  xp: number;
  inspiration: boolean;
  abilities: Record<AbilityKey, number>;
  savingThrowProficiencies: Record<AbilityKey, boolean>;
  skillProficiencies: Record<SkillKey, ProficiencyTier>;
  armorClass: number;
  initiativeBonus: number;
  speed: string;
  maxHp: number;
  currentHp: number;
  tempHp: number;
  hitDice: string;
  hitDiceUsed: number;
  deathSaveSuccesses: number;
  deathSaveFailures: number;
  attacks: Array<CharacterAttack>;
  spellcastingAbility: SpellcastingAbility;
  spellsNotes: string;
  personalityTraits: string;
  ideals: string;
  bonds: string;
  flaws: string;
  featuresAndTraits: string;
  proficienciesAndLanguages: string;
}

export const ABILITY_DEFINITIONS: ReadonlyArray<{
  key: AbilityKey;
  short: string;
  label: string;
}> = [
  { key: "str", short: "FUE", label: "Fuerza" },
  { key: "dex", short: "DES", label: "Destreza" },
  { key: "con", short: "CON", label: "Constitución" },
  { key: "int", short: "INT", label: "Inteligencia" },
  { key: "wis", short: "SAB", label: "Sabiduría" },
  { key: "cha", short: "CAR", label: "Carisma" },
];

export const SKILL_DEFINITIONS: ReadonlyArray<{
  key: SkillKey;
  label: string;
  ability: AbilityKey;
  abilityShort: string;
}> = [
  { key: "acrobacias", label: "Acrobacias", ability: "dex", abilityShort: "DES" },
  { key: "atletismo", label: "Atletismo", ability: "str", abilityShort: "FUE" },
  { key: "conocimiento_arcano", label: "C. Arcano", ability: "int", abilityShort: "INT" },
  { key: "engano", label: "Engaño", ability: "cha", abilityShort: "CAR" },
  { key: "historia", label: "Historia", ability: "int", abilityShort: "INT" },
  { key: "interpretacion", label: "Interpretación", ability: "cha", abilityShort: "CAR" },
  { key: "intimidacion", label: "Intimidación", ability: "cha", abilityShort: "CAR" },
  { key: "investigacion", label: "Investigación", ability: "int", abilityShort: "INT" },
  { key: "juego_de_manos", label: "Juego de manos", ability: "dex", abilityShort: "DES" },
  { key: "medicina", label: "Medicina", ability: "wis", abilityShort: "SAB" },
  { key: "naturaleza", label: "Naturaleza", ability: "int", abilityShort: "INT" },
  { key: "percepcion", label: "Percepción", ability: "wis", abilityShort: "SAB" },
  { key: "perspicacia", label: "Perspicacia", ability: "wis", abilityShort: "SAB" },
  { key: "persuasion", label: "Persuasión", ability: "cha", abilityShort: "CAR" },
  { key: "religion", label: "Religión", ability: "int", abilityShort: "INT" },
  { key: "sigilo", label: "Sigilo", ability: "dex", abilityShort: "DES" },
  { key: "supervivencia", label: "Supervivencia", ability: "wis", abilityShort: "SAB" },
  { key: "trato_con_animales", label: "Trato animales", ability: "wis", abilityShort: "SAB" },
];

export const ALIGNMENT_OPTIONS: ReadonlyArray<string> = [
  "Legal bueno",
  "Neutral bueno",
  "Caótico bueno",
  "Legal neutral",
  "Neutral auténtico",
  "Caótico neutral",
  "Legal malvado",
  "Neutral malvado",
  "Caótico malvado",
];

export function createDefaultCharacterSheet(): CharacterSheetData {
  return {
    background: "",
    alignment: "",
    xp: 0,
    inspiration: false,
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    savingThrowProficiencies: {
      str: false,
      dex: false,
      con: false,
      int: false,
      wis: false,
      cha: false,
    },
    skillProficiencies: {
      acrobacias: 0,
      atletismo: 0,
      conocimiento_arcano: 0,
      engano: 0,
      historia: 0,
      interpretacion: 0,
      intimidacion: 0,
      investigacion: 0,
      juego_de_manos: 0,
      medicina: 0,
      naturaleza: 0,
      percepcion: 0,
      perspicacia: 0,
      persuasion: 0,
      religion: 0,
      sigilo: 0,
      supervivencia: 0,
      trato_con_animales: 0,
    },
    armorClass: 10,
    initiativeBonus: 0,
    speed: "30 pies",
    maxHp: 10,
    currentHp: 10,
    tempHp: 0,
    hitDice: "1d8",
    hitDiceUsed: 0,
    deathSaveSuccesses: 0,
    deathSaveFailures: 0,
    attacks: [],
    spellcastingAbility: "none",
    spellsNotes: "",
    personalityTraits: "",
    ideals: "",
    bonds: "",
    flaws: "",
    featuresAndTraits: "",
    proficienciesAndLanguages: "",
  };
}

export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function getProficiencyBonus(level: number): number {
  const clamped = Math.max(1, Math.min(20, Math.trunc(level)));
  return Math.floor((clamped - 1) / 4) + 2;
}

export function formatSignedModifier(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function getSavingThrowModifier(
  sheet: CharacterSheetData,
  ability: AbilityKey,
  level: number,
): number {
  const base = getAbilityModifier(sheet.abilities[ability]);
  const bonus = sheet.savingThrowProficiencies[ability] ? getProficiencyBonus(level) : 0;
  return base + bonus;
}

export function getSkillModifier(
  sheet: CharacterSheetData,
  skillKey: SkillKey,
  level: number,
): number {
  const definition = SKILL_DEFINITIONS.find((entry) => entry.key === skillKey);
  const abilityKey: AbilityKey = definition === undefined ? "wis" : definition.ability;
  const base = getAbilityModifier(sheet.abilities[abilityKey]);
  const tier = sheet.skillProficiencies[skillKey];
  return base + getProficiencyBonus(level) * tier;
}

export function getPassivePerception(sheet: CharacterSheetData, level: number): number {
  return 10 + getSkillModifier(sheet, "percepcion", level);
}

export function getInitiativeTotal(sheet: CharacterSheetData): number {
  return getAbilityModifier(sheet.abilities.dex) + sheet.initiativeBonus;
}

export function getSpellSaveDC(sheet: CharacterSheetData, level: number): number | null {
  if (sheet.spellcastingAbility === "none") {
    return null;
  }
  return (
    8 +
    getProficiencyBonus(level) +
    getAbilityModifier(sheet.abilities[sheet.spellcastingAbility])
  );
}

export function getSpellAttackBonus(sheet: CharacterSheetData, level: number): number | null {
  if (sheet.spellcastingAbility === "none") {
    return null;
  }
  return (
    getProficiencyBonus(level) +
    getAbilityModifier(sheet.abilities[sheet.spellcastingAbility])
  );
}

function isJsonObject(value: Json | undefined): value is { [key: string]: Json | undefined } {
  return value !== null && value !== undefined && typeof value === "object" && !Array.isArray(value);
}

function readString(obj: { [key: string]: Json | undefined }, key: string, fallback: string): string {
  const value = obj[key];
  return typeof value === "string" ? value : fallback;
}

function readBoolean(
  obj: { [key: string]: Json | undefined },
  key: string,
  fallback: boolean,
): boolean {
  const value = obj[key];
  return typeof value === "boolean" ? value : fallback;
}

function readClampedInt(
  obj: { [key: string]: Json | undefined },
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const value = obj[key];
  if (typeof value !== "number" || Number.isNaN(value)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.trunc(value)));
}

function readProficiencyTier(value: Json | undefined): ProficiencyTier {
  if (value === 2) {
    return 2;
  }
  if (value === 1) {
    return 1;
  }
  return 0;
}

function readSpellcastingAbility(value: Json | undefined): SpellcastingAbility {
  if (value === "int" || value === "wis" || value === "cha") {
    return value;
  }
  return "none";
}

function readAttacks(value: Json | undefined): Array<CharacterAttack> {
  if (!Array.isArray(value)) {
    return [];
  }
  const result: Array<CharacterAttack> = [];
  for (const [index, entry] of value.entries()) {
    if (!isJsonObject(entry)) {
      continue;
    }
    result.push({
      id: readString(entry, "id", `atk-${index + 1}`),
      name: readString(entry, "name", ""),
      attackBonus: readString(entry, "attackBonus", ""),
      damage: readString(entry, "damage", ""),
    });
  }
  return result;
}

export function parseCharacterSheet(raw: Json | null | undefined): CharacterSheetData {
  const defaults = createDefaultCharacterSheet();
  if (!isJsonObject(raw ?? undefined)) {
    return defaults;
  }
  const obj = isJsonObject(raw ?? undefined) ? raw : null;
  if (obj === null || !isJsonObject(obj)) {
    return defaults;
  }

  const rawAbilities = isJsonObject(obj["abilities"]) ? obj["abilities"] : {};
  const rawSaves = isJsonObject(obj["savingThrowProficiencies"])
    ? obj["savingThrowProficiencies"]
    : {};
  const rawSkills = isJsonObject(obj["skillProficiencies"]) ? obj["skillProficiencies"] : {};

  return {
    background: readString(obj, "background", defaults.background),
    alignment: readString(obj, "alignment", defaults.alignment),
    xp: readClampedInt(obj, "xp", defaults.xp, 0, 9999999),
    inspiration: readBoolean(obj, "inspiration", defaults.inspiration),
    abilities: {
      str: readClampedInt(rawAbilities, "str", 10, 1, 30),
      dex: readClampedInt(rawAbilities, "dex", 10, 1, 30),
      con: readClampedInt(rawAbilities, "con", 10, 1, 30),
      int: readClampedInt(rawAbilities, "int", 10, 1, 30),
      wis: readClampedInt(rawAbilities, "wis", 10, 1, 30),
      cha: readClampedInt(rawAbilities, "cha", 10, 1, 30),
    },
    savingThrowProficiencies: {
      str: readBoolean(rawSaves, "str", false),
      dex: readBoolean(rawSaves, "dex", false),
      con: readBoolean(rawSaves, "con", false),
      int: readBoolean(rawSaves, "int", false),
      wis: readBoolean(rawSaves, "wis", false),
      cha: readBoolean(rawSaves, "cha", false),
    },
    skillProficiencies: {
      acrobacias: readProficiencyTier(rawSkills["acrobacias"]),
      atletismo: readProficiencyTier(rawSkills["atletismo"]),
      conocimiento_arcano: readProficiencyTier(rawSkills["conocimiento_arcano"]),
      engano: readProficiencyTier(rawSkills["engano"]),
      historia: readProficiencyTier(rawSkills["historia"]),
      interpretacion: readProficiencyTier(rawSkills["interpretacion"]),
      intimidacion: readProficiencyTier(rawSkills["intimidacion"]),
      investigacion: readProficiencyTier(rawSkills["investigacion"]),
      juego_de_manos: readProficiencyTier(rawSkills["juego_de_manos"]),
      medicina: readProficiencyTier(rawSkills["medicina"]),
      naturaleza: readProficiencyTier(rawSkills["naturaleza"]),
      percepcion: readProficiencyTier(rawSkills["percepcion"]),
      perspicacia: readProficiencyTier(rawSkills["perspicacia"]),
      persuasion: readProficiencyTier(rawSkills["persuasion"]),
      religion: readProficiencyTier(rawSkills["religion"]),
      sigilo: readProficiencyTier(rawSkills["sigilo"]),
      supervivencia: readProficiencyTier(rawSkills["supervivencia"]),
      trato_con_animales: readProficiencyTier(rawSkills["trato_con_animales"]),
    },
    armorClass: readClampedInt(obj, "armorClass", defaults.armorClass, 0, 99),
    initiativeBonus: readClampedInt(obj, "initiativeBonus", defaults.initiativeBonus, -20, 30),
    speed: readString(obj, "speed", defaults.speed),
    maxHp: readClampedInt(obj, "maxHp", defaults.maxHp, 1, 9999),
    currentHp: readClampedInt(obj, "currentHp", defaults.currentHp, 0, 9999),
    tempHp: readClampedInt(obj, "tempHp", defaults.tempHp, 0, 9999),
    hitDice: readString(obj, "hitDice", defaults.hitDice),
    hitDiceUsed: readClampedInt(obj, "hitDiceUsed", defaults.hitDiceUsed, 0, 99),
    deathSaveSuccesses: readClampedInt(obj, "deathSaveSuccesses", 0, 0, 3),
    deathSaveFailures: readClampedInt(obj, "deathSaveFailures", 0, 0, 3),
    attacks: readAttacks(obj["attacks"]),
    spellcastingAbility: readSpellcastingAbility(obj["spellcastingAbility"]),
    spellsNotes: readString(obj, "spellsNotes", ""),
    personalityTraits: readString(obj, "personalityTraits", ""),
    ideals: readString(obj, "ideals", ""),
    bonds: readString(obj, "bonds", ""),
    flaws: readString(obj, "flaws", ""),
    featuresAndTraits: readString(obj, "featuresAndTraits", ""),
    proficienciesAndLanguages: readString(obj, "proficienciesAndLanguages", ""),
  };
}

export function serializeCharacterSheet(sheet: CharacterSheetData): Json {
  return {
    background: sheet.background.trim(),
    alignment: sheet.alignment.trim(),
    xp: Math.max(0, Math.trunc(sheet.xp)),
    inspiration: sheet.inspiration,
    abilities: {
      str: Math.max(1, Math.min(30, Math.trunc(sheet.abilities.str))),
      dex: Math.max(1, Math.min(30, Math.trunc(sheet.abilities.dex))),
      con: Math.max(1, Math.min(30, Math.trunc(sheet.abilities.con))),
      int: Math.max(1, Math.min(30, Math.trunc(sheet.abilities.int))),
      wis: Math.max(1, Math.min(30, Math.trunc(sheet.abilities.wis))),
      cha: Math.max(1, Math.min(30, Math.trunc(sheet.abilities.cha))),
    },
    savingThrowProficiencies: {
      str: sheet.savingThrowProficiencies.str,
      dex: sheet.savingThrowProficiencies.dex,
      con: sheet.savingThrowProficiencies.con,
      int: sheet.savingThrowProficiencies.int,
      wis: sheet.savingThrowProficiencies.wis,
      cha: sheet.savingThrowProficiencies.cha,
    },
    skillProficiencies: {
      acrobacias: sheet.skillProficiencies.acrobacias,
      atletismo: sheet.skillProficiencies.atletismo,
      conocimiento_arcano: sheet.skillProficiencies.conocimiento_arcano,
      engano: sheet.skillProficiencies.engano,
      historia: sheet.skillProficiencies.historia,
      interpretacion: sheet.skillProficiencies.interpretacion,
      intimidacion: sheet.skillProficiencies.intimidacion,
      investigacion: sheet.skillProficiencies.investigacion,
      juego_de_manos: sheet.skillProficiencies.juego_de_manos,
      medicina: sheet.skillProficiencies.medicina,
      naturaleza: sheet.skillProficiencies.naturaleza,
      percepcion: sheet.skillProficiencies.percepcion,
      perspicacia: sheet.skillProficiencies.perspicacia,
      persuasion: sheet.skillProficiencies.persuasion,
      religion: sheet.skillProficiencies.religion,
      sigilo: sheet.skillProficiencies.sigilo,
      supervivencia: sheet.skillProficiencies.supervivencia,
      trato_con_animales: sheet.skillProficiencies.trato_con_animales,
    },
    armorClass: Math.max(0, Math.min(99, Math.trunc(sheet.armorClass))),
    initiativeBonus: Math.max(-20, Math.min(30, Math.trunc(sheet.initiativeBonus))),
    speed: sheet.speed.trim() === "" ? "30 pies" : sheet.speed.trim(),
    maxHp: Math.max(1, Math.min(9999, Math.trunc(sheet.maxHp))),
    currentHp: Math.max(0, Math.min(9999, Math.trunc(sheet.currentHp))),
    tempHp: Math.max(0, Math.min(9999, Math.trunc(sheet.tempHp))),
    hitDice: sheet.hitDice.trim(),
    hitDiceUsed: Math.max(0, Math.min(99, Math.trunc(sheet.hitDiceUsed))),
    deathSaveSuccesses: Math.max(0, Math.min(3, Math.trunc(sheet.deathSaveSuccesses))),
    deathSaveFailures: Math.max(0, Math.min(3, Math.trunc(sheet.deathSaveFailures))),
    attacks: sheet.attacks
      .filter((attack) => attack.name.trim() !== "" || attack.damage.trim() !== "")
      .map((attack) => ({
        id: attack.id,
        name: attack.name.trim(),
        attackBonus: attack.attackBonus.trim(),
        damage: attack.damage.trim(),
      })),
    spellcastingAbility: sheet.spellcastingAbility,
    spellsNotes: sheet.spellsNotes.trim(),
    personalityTraits: sheet.personalityTraits.trim(),
    ideals: sheet.ideals.trim(),
    bonds: sheet.bonds.trim(),
    flaws: sheet.flaws.trim(),
    featuresAndTraits: sheet.featuresAndTraits.trim(),
    proficienciesAndLanguages: sheet.proficienciesAndLanguages.trim(),
  };
}