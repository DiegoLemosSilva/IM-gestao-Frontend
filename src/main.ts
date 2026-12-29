import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterOutlet, withComponentInputBinding } from '@angular/router';

import { authGuard, perfilGuard, visitanteGuard } from './app/core/auth.guard';
import { authInterceptor } from './app/core/auth.interceptor';
import { ShellComponent } from './app/layout/shell.component';
import { LoginComponent } from './app/login/login.component';
import { PUBLICO_ROUTES } from './app/publico/publico.routes';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
class AppComponent {}

bootstrapApplication(AppComponent, {
  providers: [
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(
      [
        // Formulários públicos (ex.: /dinamicadeculto)
        ...PUBLICO_ROUTES,
        { path: 'login', component: LoginComponent, canActivate: [visitanteGuard] },
        {
          // Área de gestão (exige login). A raiz "/" cai aqui: sem login vai para /login.
          path: '',
          component: ShellComponent,
          canActivate: [authGuard],
          canActivateChild: [authGuard],
          children: [
            {
              path: 'atendimentos',
              loadComponent: () =>
                import('./app/gestao/atendimentos/atendimentos-lista.component').then(m => m.AtendimentosListaComponent),
            },
            {
              path: 'atendimentos/:id',
              loadComponent: () =>
                import('./app/gestao/atendimentos/atendimento-detalhe.component').then(m => m.AtendimentoDetalheComponent),
            },
            {
              path: 'contatos',
              loadComponent: () =>
                import('./app/gestao/contatos/contatos-lista.component').then(m => m.ContatosListaComponent),
            },
            {
              path: 'contatos/:id',
              loadComponent: () =>
                import('./app/gestao/contatos/contato-detalhe.component').then(m => m.ContatoDetalheComponent),
            },
            {
              path: 'formularios',
              loadComponent: () =>
                import('./app/gestao/formularios/formularios-lista.component').then(m => m.FormulariosListaComponent),
            },
            {
              path: 'formularios/:id',
              loadComponent: () =>
                import('./app/gestao/formularios/formulario-detalhe.component').then(m => m.FormularioDetalheComponent),
            },
            {
              path: 'origens',
              loadComponent: () => import('./app/gestao/origens/origens.component').then(m => m.OrigensComponent),
            },
            {
              path: 'usuarios',
              canActivate: [perfilGuard('ADMIN', 'SECRETARIA')],
              loadComponent: () => import('./app/gestao/usuarios/usuarios.component').then(m => m.UsuariosComponent),
            },
            {
              path: 'conta',
              loadComponent: () => import('./app/gestao/conta/conta.component').then(m => m.ContaComponent),
            },
            { path: '', pathMatch: 'full', redirectTo: 'atendimentos' },
          ],
        },
        { path: '**', redirectTo: '' },
      ],
      withComponentInputBinding(),
    ),
  ],
}).catch((error: unknown) => console.error(error));
