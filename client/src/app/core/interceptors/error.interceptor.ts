import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { ToastrService } from 'ngx-toastr';
import { Subject, throwError } from 'rxjs';
import { catchError, throttleTime } from 'rxjs/operators';
import { ClearUser } from '../../store/auth/auth.actions';


const sessionExpiredToastr$ = new Subject<void>();


sessionExpiredToastr$.pipe(throttleTime(5000)).subscribe(() => {
  toastrRef?.warning(
    'Your session has expired. Please login again.',
    'Session Expired',
    {
      positionClass: 'toast-top-center',
      timeOut: 5000,
    },
  );
});

let toastrRef: ToastrService | null = null;

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const store = inject(Store);
  const toastr = inject(ToastrService);

  if (!toastrRef) toastrRef = toastr;

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      handleHttpError(error, router, store);
      return throwError(() => error);
    }),
  );
};

function handleHttpError(
  error: HttpErrorResponse,
  router: Router,
  store: Store,
) {
  switch (error.status) {
    case 401:
      handleUnauthorized(error, router, store);
      break;
    case 403:
      redirectToErrorPage(router, '403');
      break;
    case 404:
      redirectToErrorPage(router, '404');
      break;
    case 408:
      redirectToErrorPage(router, '408');
      break;
    case 409:
      redirectToErrorPage(router, '409');
      break;
    case 415:
      redirectToErrorPage(router, '415');
      break;
    case 422:
      redirectToErrorPage(router, '422');
      break;
    case 429:
      redirectToErrorPage(router, '429');
      break;
  }
}

function handleUnauthorized(
  error: HttpErrorResponse,
  router: Router,
  store: Store,
) {
  if (error.error?.message === 'Unauthorized' || error.status === 401) {
    localStorage.clear();
    sessionStorage.clear();
    store.dispatch(new ClearUser());

    sessionExpiredToastr$.next();

    const returnUrl = router.url;
    router.navigate(['/login'], {
      queryParams: {
        returnUrl: returnUrl !== '/login' ? returnUrl : '/dashboard',
      },
    });
  }
}

function redirectToErrorPage(router: Router, errorCode: string) {
  if (!router.url.includes('/error/')) {
    router.navigate(['/error', errorCode]);
  }
}
