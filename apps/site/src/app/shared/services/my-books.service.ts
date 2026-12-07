import { Injectable } from '@angular/core';
import { Book, MyBookRecord } from '@book-play/models';

const STORAGE_KEY = 'myBooks';

@Injectable({
  providedIn: 'root',
})
export class MyBooksService {
  /** Adds a new record or refreshes the timestamp of the already known book. */
  addOrUpdate(book: Book): void {
    const key = this.getKey(book);
    const record: MyBookRecord = {
      key,
      name: book.full,
      url: book.id ? `/player/${book.id}` : '/player',
      timestamp: Date.now(),
    };

    const records = this.getBooks().filter((item) => item.key !== key);
    records.unshift(record);
    this.save(records);
  }

  /** Returns all records sorted by the most recently opened first. */
  getBooks(): MyBookRecord[] {
    return this.read().sort((a, b) => b.timestamp - a.timestamp);
  }

  private getKey(book: Book): string {
    return book.id ?? book.hash;
  }

  private read(): MyBookRecord[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as MyBookRecord[]) : [];
    } catch {
      return [];
    }
  }

  private save(records: MyBookRecord[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }
}
