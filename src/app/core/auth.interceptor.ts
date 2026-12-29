import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { AuthService } from './auth.service';

const ROTAS_PUBLICAS = ['/api/v1/auth/login'];

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/') || ROTAS_PUBLICAS.includes(request.url)) {
    return next(request);
  }

  const auth = inject(AuthService);
  const token = auth.token();
  const autenticada = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(autenticada).pipe(
    catchError((erro: unknown) => {
      if (erro instanceof HttpErrorResponse && erro.status === 401 && token) {
        auth.sessaoExpirada();
      }
      return throwError(() => erro);
    }),
  );
};
