import {
  convertNumbersToRussianWords,
  numberToRussianWords,
} from './number-to-words-ru';

describe('numberToRussianWords', () => {
  it('converts to nominative by default', () => {
    expect(numberToRussianWords(5)).toBe('Пять');
  });

  it('inflects into the requested case', () => {
    expect(numberToRussianWords(5, 'genitive')).toBe('Пяти');
    expect(numberToRussianWords(5, 'dative')).toBe('Пяти');
    expect(numberToRussianWords(5, 'instrumental')).toBe('Пятью');
    expect(numberToRussianWords(5, 'prepositional')).toBe('Пяти');
  });

  it('agrees with the gender of the counted noun', () => {
    expect(numberToRussianWords(1, 'nominative', 'feminine')).toBe('Одна');
    expect(numberToRussianWords(2, 'nominative', 'feminine')).toBe('Две');
    expect(numberToRussianWords(1, 'nominative', 'neuter')).toBe('Одно');
  });
});

describe('convertNumbersToRussianWords', () => {
  it('uses nominative when there is no governing context', () => {
    expect(convertNumbersToRussianWords('У меня 5 книг')).toBe(
      'У меня Пять книг'
    );
  });

  it('inflects numbers governed by a single-word preposition', () => {
    expect(convertNumbersToRussianWords('к 5 часам')).toBe('к Пяти часам');
    expect(convertNumbersToRussianWords('из 5 книг')).toBe('из Пяти книг');
    expect(convertNumbersToRussianWords('о 5 книгах')).toBe('о Пяти книгах');
    expect(convertNumbersToRussianWords('между 5 домами')).toBe(
      'между Пятью домами'
    );
  });

  it('resolves ambiguous prepositions from the following word', () => {
    expect(convertNumbersToRussianWords('с 5 друзьями')).toBe(
      'с Пятью друзьями'
    );
    expect(convertNumbersToRussianWords('с 5 лет')).toBe('с Пяти лет');
    expect(convertNumbersToRussianWords('в 5 домах')).toBe('в Пяти домах');
    expect(convertNumbersToRussianWords('в 5 часов')).toBe('в Пять часов');
  });

  it('inflects numbers governed by a compound preposition', () => {
    expect(convertNumbersToRussianWords('в течение 5 дней')).toBe(
      'в течение Пяти дней'
    );
  });

  it('ignores a preceding word that is not a preposition', () => {
    expect(convertNumbersToRussianWords('всего 5 книг')).toBe(
      'всего Пять книг'
    );
  });

  it('honors a custom default declension', () => {
    expect(
      convertNumbersToRussianWords('5 книг', { defaultDeclension: 'genitive' })
    ).toBe('Пяти книг');
  });

  it('preserves surrounding punctuation and words', () => {
    expect(convertNumbersToRussianWords('К 5 часам, ровно!')).toBe(
      'К Пяти часам, ровно!'
    );
  });
});
