import '@angular/compiler';

import {
  HTTP_INTERCEPTORS,
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';

import { ErrorNotificationService } from '../../../shared/services/error-notification.service';
import { HttpErrorInterceptor } from './http-error.interceptor';

describe('HttpErrorInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let errorNotification: { showHttpError: jest.Mock };

  beforeAll(() => {
    TestBed.initTestEnvironment(
      BrowserDynamicTestingModule,
      platformBrowserDynamicTesting()
    );
  });

  beforeEach(() => {
    errorNotification = { showHttpError: jest.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        {
          provide: ErrorNotificationService,
          useValue: errorNotification,
        },
        {
          provide: HTTP_INTERCEPTORS,
          useClass: HttpErrorInterceptor,
          multi: true,
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should pass successful responses through', () => {
    let result: unknown;

    http.get('/test').subscribe((data) => (result = data));
    httpTesting.expectOne('/test').flush({ ok: true });

    expect(result).toEqual({ ok: true });
    expect(errorNotification.showHttpError).not.toHaveBeenCalled();
  });

  it('should notify about a failed response and rethrow the error', () => {
    let receivedError: unknown;

    http
      .get('/test')
      .subscribe({ error: (error: unknown) => (receivedError = error) });

    httpTesting
      .expectOne('/test')
      .flush('Server error', { status: 500, statusText: 'Server Error' });

    expect(errorNotification.showHttpError).toHaveBeenCalledWith(
      expect.objectContaining({ status: 500 })
    );
    expect(receivedError).toBeInstanceOf(HttpErrorResponse);
  });
});
