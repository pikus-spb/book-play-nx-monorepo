import { effect, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { VOICE_CACHE_PRELOAD_EXTRA } from '@book-play/constants';
import {
  AppEventNames,
  CursorPositionService,
  DomAudioHelperService,
  DomHelperService,
  EventsStateService,
  LoadingService,
} from '@book-play/services';
import {
  debounceTime,
  firstValueFrom,
  fromEvent,
  map,
  merge,
  Observable,
  race,
  tap,
} from 'rxjs';
import { ActiveBookService } from './active-book.service';
import { AudioPreloadingService } from './audio-preloading.service';
import { MyBooksService } from './my-books.service';
import { VoiceAudioService } from './voice-audio.service';

@Injectable({
  providedIn: 'root',
})
export class AutoPlayService {
  private activeBook = inject(ActiveBookService).book;
  private loading = inject(LoadingService);
  private audioPlayer = inject(DomAudioHelperService);
  private eventStateService = inject(EventsStateService);
  private cursorPositionService = inject(CursorPositionService);
  private domHelper = inject(DomHelperService);
  private audioPreloadingService = inject(AudioPreloadingService);
  private voiceAudio = inject(VoiceAudioService);
  private myBooksService = inject(MyBooksService);
  private previousBookHash?: string;
  private preloadChain?: Promise<void>;
  private runToken = 0;

  constructor() {
    this.cursorPositionService.position$
      .pipe(
        tap(() => {
          this.domHelper.showActiveParagraph();
          if (!this.audioPlayer.stopped) {
            this.preloadParagraphsAhead(this.cursorPositionService.position);
          }
        }),
        takeUntilDestroyed()
      )
      .subscribe();

    merge(fromEvent(window, 'resize'), fromEvent(window, 'focus'))
      .pipe(
        debounceTime(200),
        tap(() => this.domHelper.showActiveParagraph()),
        takeUntilDestroyed()
      )
      .subscribe();

    effect(() => {
      const book = this.activeBook();
      if (
        book &&
        this.previousBookHash &&
        this.previousBookHash !== book.hash
      ) {
        this.stop();
        this.domHelper.showActiveParagraph();
      }
      this.previousBookHash = book?.hash;
    });
  }

  public async ensureAudioDataReady() {
    const text =
      this.activeBook()?.textParagraphs[this.cursorPositionService.position];
    if (!text || this.voiceAudio.getCached(text)) {
      return;
    }

    this.loading.start();
    try {
      await this.audioPreloadingService.preloadParagraph(
        this.cursorPositionService.position,
        VOICE_CACHE_PRELOAD_EXTRA.min
      );
    } finally {
      this.loading.end();
    }
  }

  public stop(): void {
    // Invalidate the running playback loop before stopping so it does not
    // continue with the next paragraph after the audio is rewound.
    this.runToken++;
    this.audioPlayer.reset();
    this.voiceAudio.cancelAll();
  }

  public get stopped$(): Observable<boolean> {
    return this.audioPlayer.stopped$;
  }

  public toggle(): void {
    if (this.audioPlayer.stopped) {
      this.start();
    } else {
      this.pause();
    }
  }

  /**
   * Pauses playback, keeping the current position so it can be resumed from
   * where it stopped.
   */
  public pause(): void {
    this.runToken++;
    this.audioPlayer.stop();
  }

  public async start(index = -1) {
    const token = ++this.runToken;

    const book = this.activeBook();
    if (book) {
      this.myBooksService.addOrUpdate(book);
    }

    if (index >= 0 && index < this.bookLength) {
      this.cursorPositionService.position = index;
    }

    while (true) {
      await this.autoScrollingEnded();
      if (token !== this.runToken) {
        return;
      }

      await this.ensureAudioDataReady();
      if (token !== this.runToken) {
        return;
      }

      const text =
        this.activeBook()!.textParagraphs[this.cursorPositionService.position];
      const audio = this.voiceAudio.getCached(text);

      // If the same paragraph was paused mid-playback, keep the loaded audio so
      // it continues from where it stopped instead of restarting the paragraph.
      if (!this.audioPlayer.canResume(audio)) {
        this.audioPlayer.setAudio(audio);
      }

      // Preload the following paragraphs while the current one is playing,
      // so the next paragraph is already available when playback moves on.
      this.preloadParagraphsAhead(this.cursorPositionService.position + 1);

      await this.audioPlayer.play();
      if (token !== this.runToken) {
        return;
      }

      if (
        !this.audioPlayer.stopped &&
        this.cursorPositionService.position + 1 < this.bookLength
      ) {
        this.cursorPositionService.position++;
      } else {
        break;
      }
    }
  }

  private preloadParagraphsAhead(startIndex: number): void {
    if (this.preloadChain) {
      return;
    }

    const textParagraphs = this.activeBook()?.textParagraphs;
    if (!textParagraphs) {
      return;
    }

    // Look ahead only by a bounded window. Preloading further would keep
    // growing the audio cache and evict the paragraphs about to be played.
    const endIndex = Math.min(
      startIndex + VOICE_CACHE_PRELOAD_EXTRA.default,
      textParagraphs.length
    );

    // Skip the paragraphs that are already buffered
    let index = startIndex;
    while (
      index < endIndex &&
      this.voiceAudio.getCached(textParagraphs[index])
    ) {
      index++;
    }

    if (index >= endIndex) {
      return;
    }

    this.preloadChain = this.audioPreloadingService
      .preloadParagraph(index, endIndex - index - 1)
      // Preloading is best effort: failed look-ahead must not break playback.
      .catch(() => undefined)
      .finally(() => {
        this.preloadChain = undefined;
      });
  }

  private autoScrollingEnded(): Promise<boolean> {
    // Don't care about scrolling while window is inactive
    if (!document.hasFocus()) {
      return Promise.resolve(true);
    }

    const isScrollingNow = this.eventStateService.get(
      AppEventNames.scrollingIntoView
    )();
    if (isScrollingNow) {
      return firstValueFrom(
        race(
          this.eventStateService.waitUntilObservable(
            AppEventNames.scrollingIntoView,
            false
          ),
          fromEvent(window, 'blur')
        ).pipe(map(() => true))
      );
    }
    return Promise.resolve(true);
  }

  private get bookLength(): number {
    return this.activeBook()!.textParagraphs.length;
  }
}
