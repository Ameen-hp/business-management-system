import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const platformId = inject(PLATFORM_ID);
  const router = inject(Router);

  // Prevent browser-authenticated requests during SSR.
  if (!isPlatformBrowser(platformId)) {
    return next(req);
  }

  const token = sessionStorage.getItem('jwtToken');

  // Attach JWT token to the outgoing request.
  const authReq = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
    : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // Authentication is missing or invalid.
        sessionStorage.removeItem('jwtToken');
        sessionStorage.removeItem('userEmail');
        sessionStorage.removeItem('userRole');

        router.navigate(['/login']);
      }

      if (error.status === 403) {
        console.error(
          'Access Forbidden: Check JWT authentication and Spring Security authorization.',
          error.url,
        );
      }

      if (error.status === 0) {
        console.error('Backend connection failed. Please check whether the server is running.');
      }

      return throwError(() => error);
    }),
  );
};
