import { Injectable, OnDestroy } from '@angular/core';
import {
  BehaviorSubject,
  filter,
  firstValueFrom,
  fromEvent,
  merge,
  Subject,
  take,
  takeUntil,
} from 'rxjs';

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

@Injectable({
  providedIn: 'root',
})
export class DomAudioHelperService implements OnDestroy {
  private audio!: HTMLAudioElement;
  private destroyed$ = new Subject<void>();
  private currentSource?: string;
  public stopped$ = new BehaviorSubject<boolean>(true);

  public get stopped(): boolean {
    return this.stopped$.value;
  }

  constructor() {
    this.createAudioElement();
  }

  private createAudioElement(): void {
    this.audio = document.createElement('audio');
    this.audio.setAttribute('hidden', 'true');
    document.body.appendChild(this.audio);
  }

  public setAudio(base64Data: string): void {
    if (!this.audio.paused) {
      this.audio.pause();
    }
    this.audio.src = base64Data;
    this.audio.load();
    this.currentSource = base64Data;
  }

  /**
   * Returns true when the given audio is already loaded and was paused
   * mid-playback. In that case playback can continue from the position where
   * it stopped instead of re-setting (and restarting) the audio.
   */
  public canResume(base64Data: string): boolean {
    return (
      !!base64Data &&
      this.currentSource === base64Data &&
      this.audio.currentTime > 0 &&
      !this.audio.ended
    );
  }

  public async play(): Promise<boolean | Event> {
    const voiceAudioEnded = fromEvent(this.audio, 'ended').pipe(
      take(1),
      takeUntil(this.destroyed$)
    );

    try {
      await this.audio.play();
    } catch (error) {
      // Pausing or stopping while play() is still starting rejects it with an
      // AbortError; that is a normal stop, not a failure.
      if (isAbortError(error)) {
        this.stopped$.next(true);
        return true;
      }
      throw error;
    }

    this.stopped$.next(false);

    return await firstValueFrom(
      merge(this.stopped$.pipe(filter((value) => value)), voiceAudioEnded)
    );
  }

  public stop() {
    this.audio.pause();
    this.stopped$.next(true);
  }

  /**
   * Stops playback and rewinds the audio to the beginning, so the next
   * playback starts from the current paragraph from zero.
   */
  public reset() {
    this.audio.pause();
    this.audio.currentTime = 0;
    this.currentSource = undefined;
    this.stopped$.next(true);
  }

  ngOnDestroy() {
    if (this.audio) {
      document.removeChild(this.audio);
    }
    this.destroyed$.next();
  }
}
