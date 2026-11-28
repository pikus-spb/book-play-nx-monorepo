import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { MatSnackBar, MatSnackBarRef } from '@angular/material/snack-bar';

import { ErrorToastComponent } from '../components/error-toast/error-toast.component';

const HTTP_ERROR_MESSAGES: Readonly<Record<number, string>> = {
  400: 'Некорректный запрос.',
  401: 'Требуется авторизация.',
  403: 'Доступ запрещён.',
  404: 'Запрашиваемые данные не найдены.',
  408: 'Превышено время ожидания ответа сервера.',
  429: 'Слишком много запросов. Попробуйте позже.',
};
const NETWORK_ERROR_MESSAGE =
  'Не удалось подключиться к серверу. Проверьте подключение к интернету.';
const SERVER_ERROR_MESSAGE = 'Ошибка на сервере. Попробуйте позже.';
const UNKNOWN_ERROR_MESSAGE =
  'Не удалось загрузить данные. Попробуйте ещё раз.';
const DUPLICATE_ERROR_TIMEOUT_MS = 5000;
const ERROR_TOAST_DURATION_MS = 8000;

@Injectable({
  providedIn: 'root',
})
export class ErrorNotificationService {
  private readonly snackBar = inject(MatSnackBar);
  private readonly shownAt = new Map<string, number>();
  private currentToast: MatSnackBarRef<ErrorToastComponent> | null = null;

  public showHttpError(error: HttpErrorResponse): void {
    this.show(this.getHttpErrorMessage(error));
  }

  public show(message: string): void {
    if (this.isDuplicate(message)) {
      return;
    }

    this.currentToast?.dismiss();

    const toast = this.snackBar.openFromComponent(ErrorToastComponent, {
      data: { message },
      announcementMessage: message,
      politeness: 'assertive',
      duration: ERROR_TOAST_DURATION_MS,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: 'error-toast-panel',
    });

    this.currentToast = toast;
    toast.afterDismissed().subscribe(() => {
      if (this.currentToast === toast) {
        this.currentToast = null;
      }
    });
  }

  private getHttpErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return NETWORK_ERROR_MESSAGE;
    }

    if (error.status >= 500) {
      return SERVER_ERROR_MESSAGE;
    }

    return HTTP_ERROR_MESSAGES[error.status] ?? UNKNOWN_ERROR_MESSAGE;
  }

  private isDuplicate(message: string): boolean {
    const now = Date.now();
    this.clearExpired(now);

    const shownAt = this.shownAt.get(message);
    if (shownAt !== undefined && now - shownAt < DUPLICATE_ERROR_TIMEOUT_MS) {
      return true;
    }

    this.shownAt.set(message, now);
    return false;
  }

  private clearExpired(now: number): void {
    for (const [message, shownAt] of this.shownAt) {
      if (now - shownAt >= DUPLICATE_ERROR_TIMEOUT_MS) {
        this.shownAt.delete(message);
      }
    }
  }
}
