import convertNumberToWords from 'number-to-words-ru';

/**
 * Russian grammatical cases supported by the underlying library.
 */
export type RussianDeclension =
  | 'nominative'
  | 'genitive'
  | 'dative'
  | 'accusative'
  | 'instrumental'
  | 'prepositional';

/**
 * Grammatical gender of the noun a number agrees with.
 */
export type RussianGender = 'masculine' | 'feminine' | 'neuter';

export interface ConvertNumbersToRussianWordsOptions {
  /**
   * Case used when the surrounding text does not make the required case
   * unambiguous (e.g. no preposition precedes the number).
   * @default 'nominative'
   */
  defaultDeclension?: RussianDeclension;
}

const GENDER_CODE: Readonly<Record<RussianGender, 0 | 1 | 2>> = {
  masculine: 0,
  feminine: 1,
  neuter: 2,
};

/**
 * Empty currency used only to tell the library which gender the counted noun
 * has, so that `1`/`2` are inflected correctly (`одна секунда`, `две секунды`).
 */
const GENDER_CURRENCY = {
  currencyNameCases: ['', '', ''] as [string, string, string],
  fractionalPartNameCases: ['', '', ''] as [string, string, string],
};

/**
 * Converts a number to its Russian word representation.
 * @param num - The number to convert
 * @param declension - The grammatical case to inflect the number into
 * @param gender - Gender of the noun the number agrees with
 * @returns The Russian word representation of the number
 */
export function numberToRussianWords(
  num: number,
  declension: RussianDeclension = 'nominative',
  gender: RussianGender = 'masculine'
): string {
  return convertNumberToWords.convert(num, {
    declension,
    currency: {
      ...GENDER_CURRENCY,
      currencyNounGender: { integer: GENDER_CODE[gender] },
    },
    showNumberParts: {
      fractional: false,
    },
    showCurrency: {
      integer: false,
    },
  });
}

/**
 * Prepositions that govern exactly one case regardless of the phrase.
 */
const PREPOSITION_CASES: Readonly<Record<string, RussianDeclension>> = {
  // genitive
  без: 'genitive',
  для: 'genitive',
  до: 'genitive',
  из: 'genitive',
  от: 'genitive',
  у: 'genitive',
  около: 'genitive',
  после: 'genitive',
  кроме: 'genitive',
  ради: 'genitive',
  вокруг: 'genitive',
  мимо: 'genitive',
  среди: 'genitive',
  вместо: 'genitive',
  вроде: 'genitive',
  напротив: 'genitive',
  // dative
  к: 'dative',
  ко: 'dative',
  по: 'dative',
  благодаря: 'dative',
  согласно: 'dative',
  вопреки: 'dative',
  навстречу: 'dative',
  // accusative
  про: 'accusative',
  через: 'accusative',
  сквозь: 'accusative',
  // instrumental
  над: 'instrumental',
  под: 'instrumental',
  перед: 'instrumental',
  предо: 'instrumental',
  между: 'instrumental',
  меж: 'instrumental',
  // prepositional
  при: 'prepositional',
  о: 'prepositional',
  об: 'prepositional',
  обо: 'prepositional',
};

/**
 * Prepositions whose case depends on the phrase that follows. Their case is
 * inferred from the ending of the following word where possible, otherwise the
 * per-preposition default is used.
 */
const AMBIGUOUS_PREPOSITION_DEFAULTS: Readonly<
  Record<string, RussianDeclension>
> = {
  в: 'accusative',
  во: 'accusative',
  на: 'accusative',
  за: 'accusative',
  с: 'genitive',
  со: 'genitive',
};

/**
 * Compound (multi-word) prepositions that govern a single case.
 */
const PREPOSITION_PHRASES: ReadonlyArray<readonly [string, RussianDeclension]> =
  [
    ['в течение', 'genitive'],
    ['в продолжение', 'genitive'],
    ['в виде', 'genitive'],
    ['в ходе', 'genitive'],
    ['в результате', 'genitive'],
    ['в отличие от', 'genitive'],
    ['по мере', 'genitive'],
    ['по поводу', 'genitive'],
    ['в связи с', 'instrumental'],
    ['по сравнению с', 'instrumental'],
    ['вместе с', 'instrumental'],
    ['наряду с', 'instrumental'],
    ['вслед за', 'instrumental'],
    ['несмотря на', 'accusative'],
  ];

/**
 * Endings that unambiguously mark the instrumental case, e.g. `книгами`,
 * `друзьями`, `другом`, `синим`, `лошадью`.
 */
const INSTRUMENTAL_ENDINGS = /(?:ами|ями|ыми|ими|ом|ем|ём|ым|им|ью)$/;

/**
 * Endings that unambiguously mark the prepositional case, e.g. `домах`,
 * `этажах`.
 */
const PREPOSITIONAL_ENDINGS = /(?:ах|ях)$/;

const NUMBER_PATTERN = /\d+(?:[.,]\d+)*/g;
const WORD_PATTERN = /[А-Яа-яЁё]+/g;
const FOLLOWING_WORD_PATTERN = /^\s*([А-Яа-яЁё]+)/;
const DECIMAL_SEPARATOR_PATTERN = /[.,]/;

/**
 * Returns up to `count` words that immediately precede `offset`, in order.
 */
function getPrecedingWords(
  text: string,
  offset: number,
  count: number
): string[] {
  const words = text.slice(0, offset).match(WORD_PATTERN) ?? [];
  return words.slice(-count).map((word) => word.toLowerCase());
}

/**
 * Returns the first word that follows `offset`, lower-cased.
 */
function getFollowingWord(text: string, offset: number): string | undefined {
  return text.slice(offset).match(FOLLOWING_WORD_PATTERN)?.[1]?.toLowerCase();
}

/**
 * Infers the case of an ambiguous preposition from the word that follows the
 * number. Returns `undefined` when the ending is not decisive.
 */
function detectCaseFromFollowingWord(
  text: string,
  offset: number
): RussianDeclension | undefined {
  const followingWord = getFollowingWord(text, offset);
  if (!followingWord) {
    return undefined;
  }
  if (INSTRUMENTAL_ENDINGS.test(followingWord)) {
    return 'instrumental';
  }
  if (PREPOSITIONAL_ENDINGS.test(followingWord)) {
    return 'prepositional';
  }
  return undefined;
}

/**
 * Infers the grammatical case required by the context around a number.
 * @param text - The whole input text
 * @param offset - The offset where the number starts
 * @param endOffset - The offset where the number ends
 * @param fallback - Case to use when the context is not decisive
 */
function detectDeclension(
  text: string,
  offset: number,
  endOffset: number,
  fallback: RussianDeclension
): RussianDeclension {
  const words = getPrecedingWords(text, offset, 3);
  if (words.length === 0) {
    return fallback;
  }

  const phrase = words.join(' ');
  for (const [preposition, declension] of PREPOSITION_PHRASES) {
    if (phrase.endsWith(preposition)) {
      return declension;
    }
  }

  const previousWord = words[words.length - 1];
  if (previousWord in PREPOSITION_CASES) {
    return PREPOSITION_CASES[previousWord];
  }
  if (previousWord in AMBIGUOUS_PREPOSITION_DEFAULTS) {
    return (
      detectCaseFromFollowingWord(text, endOffset) ??
      AMBIGUOUS_PREPOSITION_DEFAULTS[previousWord]
    );
  }
  return fallback;
}

/**
 * Converts text containing numbers to their Russian word representations,
 * inflecting each number into the grammatical case required by its context
 * (most notably by a preceding preposition).
 * @param text - The input text that may contain numbers
 * @param options - Conversion options
 * @returns The text with all numbers converted to Russian words
 */
export function convertNumbersToRussianWords(
  text: string,
  options: ConvertNumbersToRussianWordsOptions = {}
): string {
  const fallback = options.defaultDeclension ?? 'nominative';

  return text.replace(NUMBER_PATTERN, (match, offset: number) => {
    const declension = detectDeclension(
      text,
      offset,
      offset + match.length,
      fallback
    );

    // Split on decimal separators and process each numeric segment separately
    const parts = match
      .split(DECIMAL_SEPARATOR_PATTERN)
      .filter((part) => part !== '');
    if (parts.length > 1) {
      // Convert each part separately and join with spaces
      return parts
        .map((part) => numberToRussianWords(parseInt(part, 10), declension))
        .join(' ');
    }
    return numberToRussianWords(parseInt(match, 10), declension);
  });
}
