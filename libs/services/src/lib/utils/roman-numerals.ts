import {
    convertNumbersToRussianWords,
    ConvertNumbersToRussianWordsOptions,
} from './number-to-words-ru';

const ROMAN_VALUES: Readonly<Record<string, number>> = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
};

/**
 * Canonical uppercase Roman numeral from 1 to 3999. Rejecting non-canonical
 * sequences (e.g. `ABC`, `IIII`) keeps prose words from being mistaken for
 * numerals.
 */
const CANONICAL_ROMAN_PATTERN =
  /^(M{0,3})(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

/**
 * A standalone uppercase Roman numeral token. Boundaries exclude Latin and
 * Cyrillic letters and digits so numerals inside longer tokens are ignored.
 */
const ROMAN_IN_TEXT_PATTERN =
  /(?<![A-Za-zА-Яа-яЁё0-9])[IVXLCDM]+(?![A-Za-zА-Яа-яЁё0-9])/g;

/**
 * Converts a Roman numeral to its Arabic value.
 * @param roman - Uppercase Roman numeral, e.g. `XIV`
 * @returns The Arabic value, or `null` if the input is not a canonical numeral
 */
export function romanToArabic(roman: string): number | null {
  if (!roman || !CANONICAL_ROMAN_PATTERN.test(roman)) {
    return null;
  }

  let total = 0;
  for (let index = 0; index < roman.length; index++) {
    const current = ROMAN_VALUES[roman[index]] ?? 0;
    const next =
      index + 1 < roman.length ? (ROMAN_VALUES[roman[index + 1]] ?? 0) : 0;
    total += current < next ? -current : current;
  }

  return total > 0 ? total : null;
}

/**
 * Replaces standalone, canonical Roman numerals in the text with their Arabic
 * values, leaving everything else untouched. This lets the shared number
 * pipeline handle grammatical case and declension.
 * @param text - The input text that may contain Roman numerals
 * @returns The text with Roman numerals replaced by Arabic digits
 */
export function replaceRomanNumeralsWithArabic(text: string): string {
  return text.replace(ROMAN_IN_TEXT_PATTERN, (match) => {
    const value = romanToArabic(match);
    return value === null ? match : String(value);
  });
}

/**
 * Converts Roman numerals (and any other numbers) in the text to Russian
 * words.
 * @param text - The input text that may contain Roman numerals
 * @param options - Conversion options passed to the number converter
 * @returns The text with Roman numerals converted to Russian words
 */
export function convertRomanNumeralsToRussianWords(
  text: string,
  options: ConvertNumbersToRussianWordsOptions = {}
): string {
  return convertNumbersToRussianWords(
    replaceRomanNumeralsWithArabic(text),
    options
  );
}
