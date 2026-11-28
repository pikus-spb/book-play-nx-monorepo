import { inject, Injectable } from '@angular/core';
import { VOICE_CACHE_PRELOAD_EXTRA } from '@book-play/constants';
import { DomAudioHelperService } from '@book-play/services';
import { ActiveBookService } from './active-book.service';
import { VoiceAudioService } from './voice-audio.service';

@Injectable({
  providedIn: 'root',
})
export class AudioPreloadingService {
  private activeBook = inject(ActiveBookService).book;
  private voiceAudio = inject(VoiceAudioService);
  private audioPlayer = inject(DomAudioHelperService);

  public async preloadParagraph(
    startIndex: number,
    extra: number = VOICE_CACHE_PRELOAD_EXTRA.default
  ): Promise<void> {
    const textParagraphs = this.activeBook()?.textParagraphs;
    const dataIsValid =
      textParagraphs &&
      textParagraphs.length > 0 &&
      startIndex >= 0 &&
      startIndex < textParagraphs.length;

    if (!dataIsValid) {
      return;
    }

    const endIndex =
      startIndex + extra < textParagraphs.length
        ? startIndex + extra
        : textParagraphs.length - 1;

    // A controller per preloading run, so one run can never cancel requests
    // started by another (e.g. the paragraph the player is waiting for).
    const controller = new AbortController();

    for (let i = startIndex; i <= endIndex; i++) {
      // Always load the requested paragraph: playback depends on it.
      // Only the look-ahead is abandoned once playback has been stopped.
      if (i > startIndex && this.audioPlayer.stopped) {
        controller.abort();
        break;
      }

      await this.voiceAudio.load(textParagraphs[i], controller.signal);
    }
  }
}
