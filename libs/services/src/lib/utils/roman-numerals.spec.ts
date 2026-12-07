import {
    convertRomanNumeralsToRussianWords,
    replaceRomanNumeralsWithArabic,
    romanToArabic,
} from './roman-numerals';

describe('romanToArabic', () => {
  it('parses canonical numerals', () => {
    expect(romanToArabic('I')).toBe(1);
    expect(romanToArabic('IV')).toBe(4);
    expect(romanToArabic('IX')).toBe(9);
    expect(romanToArabic('XL')).toBe(40);
    expect(romanToArabic('XC')).toBe(90);
    expect(romanToArabic('CD')).toBe(400);
    expect(romanToArabic('CM')).toBe(900);
    expect(romanToArabic('MCMXCIV')).toBe(1994);
    expect(romanToArabic('MMXXIV')).toBe(2024);
  });

  it('rejects invalid or non-canonical input', () => {
    expect(romanToArabic('')).toBeNull();
    expect(romanToArabic('ABC')).toBeNull();
    expect(romanToArabic('IIII')).toBeNull();
    expect(romanToArabic('iv')).toBeNull();
  });
});

describe('replaceRomanNumeralsWithArabic', () => {
  it('replaces standalone numerals only', () => {
    expect(replaceRomanNumeralsWithArabic('Глава IV')).toBe('Глава 4');
    expect(replaceRomanNumeralsWithArabic('Пётр I')).toBe('Пётр 1');
    expect(replaceRomanNumeralsWithArabic('XX век')).toBe('20 век');
    expect(replaceRomanNumeralsWithArabic('IV-й')).toBe('4-й');
  });

  it('leaves words and non-canonical sequences untouched', () => {
    expect(replaceRomanNumeralsWithArabic('CIVIL')).toBe('CIVIL');
    expect(replaceRomanNumeralsWithArabic('книга')).toBe('книга');
  });
});

describe('convertRomanNumeralsToRussianWords', () => {
  it('converts Roman numerals to Russian words', () => {
    expect(convertRomanNumeralsToRussianWords('Глава IV')).toBe('Глава Четыре');
    expect(convertRomanNumeralsToRussianWords('XXI век')).toBe(
      'Двадцать один век'
    );
  });
});
