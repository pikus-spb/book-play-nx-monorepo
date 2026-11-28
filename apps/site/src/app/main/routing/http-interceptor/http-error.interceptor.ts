import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';

import { ErrorNotificationService } from '../../../shared/services/error-notification.service';

@Injectable()
export class HttpErrorInterceptor implements HttpInterceptor {
  private readonly errorNotification = inject(ErrorNotificationService);

  intercept(
    request: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse) {
          this.errorNotification.showHttpError(error);
        }

        return throwError(() => error);
      })
    );
  }
}
