import { TtsParams } from '@book-play/models';
import { Log } from '@book-play/utils-common';
import {
  appendSilence,
  getRandomFileNames,
  pitch,
  rate,
  removeFiles,
  removeSilence,
  throwIfAborted,
} from '@book-play/utils-node';
import { Blob } from 'buffer';
import fs from 'fs';

const F5_RATE_OFFSET = 4;

export default class F5TtsApp {
  @Log()
  public async runTts(params: TtsParams, signal?: AbortSignal): Promise<Blob> {
    let { text } = params;
    const files = getRandomFileNames(5, '.mp3');

    // Фикс скорости для F5-TTS
    const rateParam = String(Number(params.rate ?? 0) + F5_RATE_OFFSET);

    try {
      throwIfAborted(signal);

      text = text.padEnd(20, '.');

      const response = await fetch(
        `http://127.0.0.1:4123/speech/${encodeURIComponent(text)}`,
        { signal }
      );
      const result = Buffer.from(await response.arrayBuffer());

      throwIfAborted(signal);
      fs.writeFileSync(files[0], result);

      await appendSilence(files[0], files[1], 0.7, {
        signal,
      });
      await pitch(params.pitch ?? '0', '24000', files[1], files[2], { signal });
      await rate(rateParam, files[2], files[3], { signal });
      await removeSilence(files[3], files[4], { signal });

      throwIfAborted(signal);
      const buffer = fs.readFileSync(files[4]);

      return new Blob([buffer]);
    } finally {
      removeFiles(files);
    }
  }
}
