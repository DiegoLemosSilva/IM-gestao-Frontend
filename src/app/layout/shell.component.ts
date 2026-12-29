import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { PERFIS } from '../core/api.models';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topo">
      <div class="topo-conteudo">
        <strong class="marca">IM Gestão</strong>
        <nav aria-label="Principal">
          <a routerLink="/atendimentos" routerLinkActive="ativo">Atendimentos</a>
          <a routerLink="/contatos" routerLinkActive="ativo">Contatos</a>
          <a routerLink="/formularios" routerLinkActive="ativo">Formulários</a>
          <a routerLink="/origens" routerLinkActive="ativo">Origens</a>
          <a routerLink="/usuarios" routerLinkActive="ativo">Usuários</a>
        </nav>
        <div class="usuario">
          @if (auth.usuario(); as usuario) {
            <a routerLink="/conta" class="nome" title="Minha conta">
              {{ usuario.nome }} · {{ perfis[usuario.perfil] }}
            </a>
          }
          <button type="button" class="secondary" (click)="auth.sair()">Sair</button>
        </div>
      </div>
    </header>
    <main class="page">
      <router-outlet />
    </main>
  `,
  styles: `
    .topo {
      background: var(--color-surface);
      border-bottom: 1px solid var(--color-border);
    }
    .topo-conteudo {
      max-width: 1100px;
      margin: 0 auto;
      padding: .75rem 1rem;
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      align-items: center;
    }
    .marca { font-size: 1.1rem; }
    nav { display: flex; flex-wrap: wrap; gap: .25rem; flex: 1; }
    nav a {
      padding: .35rem .7rem;
      border-radius: 6px;
      text-decoration: none;
      color: var(--color-text);
    }
    nav a.ativo { background: var(--color-ink); color: #fff; }
    .usuario { display: flex; gap: .75rem; align-items: center; font-size: .875rem; }
    .nome { color: var(--color-muted); text-decoration: none; }
  `,
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly perfis = PERFIS;
}
