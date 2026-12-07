import { expandRussianAbbreviations } from './abbreviations-ru';

describe('expandRussianAbbreviations', () => {
  it('expands common abbreviations', () => {
    expect(expandRussianAbbreviations('и т.д.')).toBe('и так далее');
    expect(expandRussianAbbreviations('т.е.')).toBe('то есть');
    expect(expandRussianAbbreviations('и т.п.')).toBe('и тому подобное');
    expect(expandRussianAbbreviations('до н.э.')).toBe('до нашей эры');
    expect(expandRussianAbbreviations('и др.')).toBe('и другие');
    expect(expandRussianAbbreviations('см. рис.')).toBe('смотри рисунок');
  });

  it('expands units with the correct gender and plural form', () => {
    expect(expandRussianAbbreviations('5 сек.')).toBe('Пять секунд');
    expect(expandRussianAbbreviations('1 сек.')).toBe('Одна секунда');
    expect(expandRussianAbbreviations('2 сек.')).toBe('Две секунды');
    expect(expandRussianAbbreviations('22 сек.')).toBe('Двадцать две секунды');
    expect(expandRussianAbbreviations('12 мин.')).toBe('Двенадцать минут');
    expect(expandRussianAbbreviations('1 кг')).toBe('Один килограмм');
    expect(expandRussianAbbreviations('2 кг')).toBe('Два килограмма');
    expect(expandRussianAbbreviations('5 тыс.')).toBe('Пять тысяч');
  });

  it('does not corrupt decimals or ambiguous abbreviations', () => {
    expect(expandRussianAbbreviations('1,5 кг')).toBe('1,5 кг');
    expect(expandRussianAbbreviations('1812 г.')).toBe('1812 г.');
  });
});
