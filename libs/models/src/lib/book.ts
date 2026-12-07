import { Author } from './author';
import { ImageBase64Data } from './base64';

export interface DBBook {
  id: string;
  authorId: string;
  first: string;
  last: string;
  name: string;
  annotation?: string;
  genres?: Genre;
  date?: string;
  full: string;
  cover?: string;
  rating?: number;
  paragraphs: string;
  blocked: boolean;
}

export interface BasicBookData {
  id: string;
  full: string;
}

export interface BookData extends BasicBookData {
  rating: number;
  genres: string;
}

export interface AdvancedSearchParams {
  genres: Genre[];
  rating: number;
}

export interface MyBookRecord {
  /** Stable identifier: DB book id, or a book hash for locally imported files. */
  key: string;
  /** Book display name (author - title). */
  name: string;
  /** URL that reopens the book in the player. */
  url: string;
  /** Timestamp (ms) of the last time the book was opened. */
  timestamp: number;
}

export class Book {
  public id?: string;
  public authorId?: string;
  public author!: Author;
  public name!: string;
  public annotation?: string;
  public genres?: Genre[];
  public date?: string;
  public cover?: ImageBase64Data;
  public rating?: number;
  public paragraphs!: string[];
  public blocked!: boolean;
  public textParagraphs: string[] = [];

  constructor(obj: Partial<Book>) {
    Object.assign(this, { ...obj });

    this.textParagraphs = filterTextParagraphs(this.paragraphs);

    if (obj.author) {
      this.author = new Author(obj.author);
    }
    if (obj.cover) {
      this.cover = new ImageBase64Data(obj.cover);
    }
  }

  public get full(): string {
    if (this.author.full) {
      return `${this.author.full} - ${this.name}`;
    } else {
      return this.name;
    }
  }

  public get hash(): string {
    return `${this.author.first}${this.author.last}${this.name}${this.paragraphs.length}`;
  }
}

export type Genre = string;

export function filterTextParagraphs(paragraphs: string[]): string[] {
  return paragraphs.filter((item) => isTextParagraph(item));
}

export function isTextParagraph(paragraph: string): boolean {
  return !paragraph.startsWith('{');
}
