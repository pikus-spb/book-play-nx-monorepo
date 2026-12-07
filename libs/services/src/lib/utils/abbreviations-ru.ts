import { numberToRussianWords, RussianGender } from './number-to-words-ru';

interface Unit {
  /** Nominative forms for 1, 2-4 and 5+ (e.g. `секунда`, `секунды`, `секунд`). */
  readonly forms: readonly [string, string, string];
  readonly gender: RussianGender;
}

/**
 * Abbreviated units that can follow a number. Ambiguous abbreviations (`г.`,
 * `ч.`, `д.`, `в.`) are intentionally omitted: their expansion depends on the
 * phrase (e.g. `г.` may mean "год", "город", "грамм" or "господин").
 */
const UNITS: Readonly<Record<string, Unit>> = {
  сек: { forms: ['секунда', 'секунды', 'секунд'], gender: 'feminine' },
  мин: { forms: ['минута', 'минуты', 'минут'], gender: 'feminine' },
  шт: { forms: ['штука', 'штуки', 'штук'], gender: 'feminine' },
  тыс: { forms: ['тысяча', 'тысячи', 'тысяч'], gender: 'feminine' },
  коп: { forms: ['копейка', 'копейки', 'копеек'], gender: 'feminine' },
  руб: { forms: ['рубль', 'рубля', 'рублей'], gender: 'masculine' },
  кг: {
    forms: ['килограмм', 'килограмма', 'килограммов'],
    gender: 'masculine',
  },
  км: { forms: ['километр', 'километра', 'километров'], gender: 'masculine' },
  см: {
    forms: ['сантиметр', 'сантиметра', 'сантиметров'],
    gender: 'masculine',
  },
  мм: {
    forms: ['миллиметр', 'миллиметра', 'миллиметров'],
    gender: 'masculine',
  },
  млрд: { forms: ['миллиард', 'миллиарда', 'миллиардов'], gender: 'masculine' },
  млн: { forms: ['миллион', 'миллиона', 'миллионов'], gender: 'masculine' },
  л: { forms: ['литр', 'литра', 'литров'], gender: 'masculine' },
};

const UNIT_ALTERNATION = Object.keys(UNITS)
  .sort((a, b) => b.length - a.length)
  .join('|');

/**
 * Matches a number immediately followed by a unit abbreviation, e.g. `5 сек.`,
 * `12 мин`, `100 км`.
 */
const NUMBER_WITH_UNIT_PATTERN = new RegExp(
  `(?<![\\d.,])(\\d+)\\s*(${UNIT_ALTERNATION})\\.?(?![А-Яа-яЁё])`,
  'gi'
);

interface ReplacementRule {
  readonly pattern: RegExp;
  readonly replacement: string;
}

const CYRILLIC = 'А-Яа-яЁё';

/**
 * Builds a case-insensitive pattern that only matches the abbreviation as a
 * standalone token (not inside a longer word).
 */
function standalone(source: string): RegExp {
  return new RegExp(`(?<![${CYRILLIC}])${source}(?![${CYRILLIC}])`, 'gi');
}

/**
 * Common book abbreviations with a stable, unambiguous reading.
 */
const ABBREVIATION_RULES: readonly ReplacementRule[] = [
  { pattern: standalone('т\\.\\s*д\\.'), replacement: 'так далее' },
  { pattern: standalone('т\\.\\s*п\\.'), replacement: 'тому подобное' },
  { pattern: standalone('т\\.\\s*е\\.'), replacement: 'то есть' },
  { pattern: standalone('т\\.\\s*к\\.'), replacement: 'так как' },
  { pattern: standalone('т\\.\\s*ч\\.'), replacement: 'том числе' },
  { pattern: standalone('т\\.\\s*н\\.'), replacement: 'так называемый' },
  { pattern: standalone('н\\.\\s*э\\.'), replacement: 'нашей эры' },
  { pattern: standalone('напр\\.'), replacement: 'например' },
  { pattern: standalone('см\\.'), replacement: 'смотри' },
  { pattern: standalone('ср\\.'), replacement: 'сравни' },
  { pattern: standalone('проф\\.'), replacement: 'профессор' },
  { pattern: standalone('акад\\.'), replacement: 'академик' },
  { pattern: standalone('стр\\.'), replacement: 'страница' },
  { pattern: standalone('рис\\.'), replacement: 'рисунок' },
  { pattern: standalone('табл\\.'), replacement: 'таблица' },
  { pattern: standalone('изд\\.'), replacement: 'издание' },
  { pattern: standalone('гл\\.'), replacement: 'глава' },
  { pattern: standalone('ул\\.'), replacement: 'улица' },
  { pattern: standalone('им\\.'), replacement: 'имени' },
  { pattern: standalone('др\\.'), replacement: 'другие' },
  { pattern: standalone('пр\\.'), replacement: 'прочее' },
  { pattern: standalone('руб\\.'), replacement: 'рублей' },
  { pattern: standalone('коп\\.'), replacement: 'копеек' },
  { pattern: standalone('тыс\\.'), replacement: 'тысяч' },
  { pattern: standalone('млрд\\.'), replacement: 'миллиард' },
  { pattern: standalone('млн\\.'), replacement: 'миллион' },
];

/**
 * Picks the correct Russian plural form for a count.
 * @param count - The numeric count
 * @param forms - Forms for 1, 2-4 and 5+ items
 */
function pluralizeRu(
  count: number,
  forms: readonly [string, string, string]
): string {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) {
    return forms[2];
  }
  if (mod10 === 1) {
    return forms[0];
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return forms[1];
  }
  return forms[2];
}

/**
 * Expands a number followed by an abbreviated unit into words, agreeing with
 * the unit in gender and number, e.g. `5 сек.` -> `Пять секунд`,
 * `1 мин.` -> `Одна минута`, `2 кг` -> `Два килограмма`.
 */
function expandNumberWithUnit(
  match: string,
  count: string,
  unitAbbreviation: string
): string {
  const unit = UNITS[unitAbbreviation.toLowerCase()];
  if (!unit) {
    return match;
  }
  const value = parseInt(count, 10);
  return `${numberToRussianWords(
    value,
    'nominative',
    unit.gender
  )} ${pluralizeRu(value, unit.forms)}`;
}

/**
 * Expands commonly used Russian abbreviations into full words so that a
 * text-to-speech engine pronounces them naturally.
 *
 * Numbers followed by a unit abbreviation are converted together so the unit
 * agrees with the number. Other digits are left untouched (use
 * {@link convertNumbersToRussianWords} for those).
 * @param text - The input text that may contain abbreviations
 * @returns The text with abbreviations expanded
 */
export function expandRussianAbbreviations(text: string): string {
  const withUnits = text.replace(
    NUMBER_WITH_UNIT_PATTERN,
    expandNumberWithUnit
  );

  return ABBREVIATION_RULES.reduce(
    (result, rule) => result.replace(rule.pattern, rule.replacement),
    withUnits
  );
}
