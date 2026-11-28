import { ChildProcess, spawn } from 'child_process';

export interface AudioProcessingOptions {
  signal?: AbortSignal;
}

export function createAbortError(): Error {
  const abortError = new Error('Http request cancelled');
  abortError.name = 'AbortError';
  return abortError;
}

export function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError();
  }
}

export function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }

  const maybeAbortError = err as { name?: unknown; message?: unknown };

  return (
    maybeAbortError.name === 'AbortError' ||
    maybeAbortError.message === 'Http request cancelled'
  );
}

function killProcess(
  childProcess: ChildProcess,
  signal: NodeJS.Signals = 'SIGTERM'
): void {
  if (!childProcess.pid) {
    return;
  }

  try {
    if (process.platform === 'win32') {
      childProcess.kill();
    } else {
      process.kill(-childProcess.pid, signal);
    }
  } catch {
    try {
      childProcess.kill(signal);
    } catch {
      // The process may already be gone.
    }
  }
}

const FORCE_KILL_TIMEOUT = 1000;

export function runProcess(
  command: string,
  args: string[],
  options: AudioProcessingOptions = {}
): Promise<void> {
  return new Promise((resolve, reject) => {
    throwIfAborted(options.signal);

    let settled = false;
    let aborted = false;
    let childProcess: ChildProcess;
    let forceKillTimeout: NodeJS.Timeout | undefined;

    const cleanup = () => {
      options.signal?.removeEventListener('abort', abortHandler);

      if (forceKillTimeout) {
        clearTimeout(forceKillTimeout);
        forceKillTimeout = undefined;
      }
    };

    const resolveOnce = () => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();
      resolve();
    };

    const rejectOnce = (err: unknown) => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();
      reject(err);
    };

    const abortHandler = () => {
      if (settled || aborted) {
        return;
      }

      aborted = true;
      killProcess(childProcess);

      // Reject only once the process has exited, so it cannot recreate its
      // output files after the caller cleans them up.
      forceKillTimeout = setTimeout(() => {
        killProcess(childProcess, 'SIGKILL');
        rejectOnce(createAbortError());
      }, FORCE_KILL_TIMEOUT);
    };

    try {
      // Ignore stdio: unconsumed pipes can fill up and block the process.
      childProcess = spawn(command, args, {
        detached: true,
        stdio: 'ignore',
      });
    } catch (e) {
      rejectOnce(e);
      return;
    }

    options.signal?.addEventListener('abort', abortHandler, { once: true });

    if (options.signal?.aborted) {
      abortHandler();
      return;
    }

    childProcess.on('error', (err) => {
      rejectOnce(aborted ? createAbortError() : err);
    });
    childProcess.on('close', () => {
      if (aborted) {
        rejectOnce(createAbortError());
      } else {
        resolveOnce();
      }
    });
  });
}
