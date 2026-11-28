import fs from 'fs';
import * as win1251 from 'windows-1251';

export function readFile(file: string, detectEncoding = true): Promise<string> {
  return new Promise((resolve, reject) => {
    fs.readFile(file, null, (err: Error, data: string) => {
      if (err) {
        reject(err);
      } else {
        if (detectEncoding) {
          try {
            const encoding = data
              .toString()
              .match(/encoding="([^"]+)"/)[1]
              .toLowerCase();

            if (encoding === 'windows-1251') {
              data = win1251.decode(data);
              data = data.replace('windows-1251', 'UTF-8');
            }
          } catch (e) {
            reject(e);
          }
        }

        resolve(data.toString());
      }
    });
  });
}

export function writeToFile(text: string, file: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    fs.writeFile(file, text, (err: Error) => {
      if (err) {
        console.error(err);
        reject(err);
      } else {
        resolve(true);
      }
    });
  });
}

// /dev/shm is a RAM disk on Ubuntu, so temporary files never hit the disk.
const TEMP_FILES_PATH = '/dev/shm/';
const TEMP_FILE_PREFIX = 'file-';

export function getRandomFileName(
  extension: string,
  additionalPath = ''
): string {
  return (
    TEMP_FILES_PATH +
    additionalPath +
    TEMP_FILE_PREFIX +
    Math.random() +
    extension
  );
}

export function getRandomFileNames(
  count: number,
  extension: string,
  additionalPath = ''
): string[] {
  return Array(count)
    .fill(null)
    .map(() => getRandomFileName(extension, additionalPath));
}

export function removeFiles(files: string[]): void {
  files.forEach((file) => {
    try {
      fs.unlinkSync(file);
    } catch {
      // The file may already be gone or still be in use; nothing else to do.
    }
  });
}

/**
 * Removes temporary files left behind by a previous process (for example
 * after a crash). Should be called once on startup, before handling requests.
 * Only one tts-api instance can listen on its ports, so no other instance is
 * using these files at that moment.
 */
export function removeStaleTempFiles(): number {
  let fileNames: string[];
  try {
    fileNames = fs.readdirSync(TEMP_FILES_PATH);
  } catch {
    return 0;
  }

  let removed = 0;
  fileNames.forEach((fileName) => {
    // Only our mp3 intermediate files, not unrelated files in /dev/shm.
    if (!fileName.startsWith(TEMP_FILE_PREFIX) || !fileName.endsWith('.mp3')) {
      return;
    }

    try {
      fs.unlinkSync(TEMP_FILES_PATH + fileName);
      removed++;
    } catch {
      // Ignore files that are already gone or cannot be removed.
    }
  });

  return removed;
}
