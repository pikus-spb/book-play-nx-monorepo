import { inject, Injectable } from '@angular/core';
import { VOICE_CACHE_PRELOAD_EXTRA } from '@book-play/constants';
import { TtsApiService } from '@book-play/services';
import { blobToBase64 } from '@book-play/utils-browser';
import { firstValueFrom, fromEvent, switchMap, takeUntil } from 'rxjs';

interface AudioCacheRecord {
  data: string;
  timestamp: number;
}

@Injectable({
  providedIn: 'root',
})
export class VoiceAudioService {
  private ttsApiService = inject(TtsApiService);
  private cache = new Map<string, AudioCacheRecord>();
  private inflight = new Map<string, Promise<string>>();
  private activeControllers = new Set<AbortController>();

  getCached(text: string): string {
    return this.cache.get(text)?.data ?? '';
  }

  async load(text: string, signal: AbortSignal): Promise<string> {
    const cached = this.getCached(text);
    if (cached) {
      return cached;
    }

    const pending = this.inflight.get(text);
    if (pending) {
      return pending;
    }
    if (signal.aborted) {
      return '';
    }

    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) {
      controller.abort();
    }
    this.activeControllers.add(controller);

    const abort$ = fromEvent(controller.signal, 'abort');
    const request = firstValueFrom(
      this.ttsApiService
        .textToSpeech(text)
        .pipe(switchMap(blobToBase64), takeUntil(abort$))
    )
      .then((data) => {
        this.cache.set(text, { data, timestamp: Date.now() });
        this.cleanUpCache();
        return data;
      })
      .catch((error: unknown) => {
        // A cancelled request is expected when playback is stopped.
        if (controller.signal.aborted) {
          return '';
        }
        throw error;
      })
      .finally(() => {
        signal.removeEventListener('abort', abort);
        this.activeControllers.delete(controller);
        this.inflight.delete(text);
      });

    this.inflight.set(text, request);
    return request;
  }

  /**
   * Cancels every TTS request that is currently in flight. Cached audio is
   * kept, so already loaded paragraphs do not need to be requested again.
   */
  cancelAll(): void {
    for (const controller of Array.from(this.activeControllers)) {
      controller.abort();
    }
  }

  reset(): void {
    this.cache.clear();
  }

  private cleanUpCache(): void {
    const overLimitCount = this.cache.size - VOICE_CACHE_PRELOAD_EXTRA.max;
    if (overLimitCount <= 0) {
      return;
    }

    const keysToDelete = Array.from(this.cache.entries())
      .sort((a, b) => a[1].timestamp - b[1].timestamp)
      .slice(0, overLimitCount)
      .map(([key]) => key);

    keysToDelete.forEach((key) => this.cache.delete(key));
  }
}
