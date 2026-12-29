import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { PerfilUsuario } from './api.models';
import { AuthService } from './auth.service';

/** Exige usuário autenticado; caso contrário redireciona para /login. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.autenticado() ? true : router.createUrlTree(['/login']);
};

/** Exige um dos perfis informados; caso contrário redireciona para a área inicial. */
export const perfilGuard = (...perfis: PerfilUsuario[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.autenticado()) return router.createUrlTree(['/login']);
  return auth.possuiPerfil(...perfis) ? true : router.createUrlTree(['/atendimentos']);
};

/** Impede que usuário já autenticado volte à tela de login. */
export const visitanteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.autenticado() ? router.createUrlTree(['/atendimentos']) : true;
};
