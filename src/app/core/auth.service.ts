import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { PerfilUsuario, TokenResponse, Usuario } from './api.models';

const CHAVE_TOKEN = 'im-gestao.token';
const CHAVE_USUARIO = 'im-gestao.usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(this.lerToken());
  private readonly _usuario = signal<Usuario | null>(this.lerUsuario());

  readonly usuario = this._usuario.asReadonly();
  readonly autenticado = computed(() => this._token() !== null);
  readonly ehAdmin = computed(() => this._usuario()?.perfil === 'ADMIN');

  token(): string | null {
    return this._token();
  }

  possuiPerfil(...perfis: PerfilUsuario[]): boolean {
    const perfil = this._usuario()?.perfil;
    return !!perfil && perfis.includes(perfil);
  }

  entrar(email: string, senha: string): Observable<TokenResponse> {
    return this.http.post<TokenResponse>('/api/v1/auth/login', { email, senha }).pipe(
      tap(resposta => this.guardar(resposta.accessToken, resposta.usuario)),
    );
  }

  atualizarUsuario(): Observable<Usuario> {
    return this.http.get<Usuario>('/api/v1/auth/me').pipe(
      tap(usuario => {
        this._usuario.set(usuario);
        sessionStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
      }),
    );
  }

  trocarSenha(atual: string, nova: string): Observable<void> {
    return this.http.patch<void>('/api/v1/auth/senha', { atual, nova });
  }

  /** A API é stateless e não possui endpoint de logout: encerra a sessão apenas no navegador. */
  sair(): void {
    this.limpar();
    void this.router.navigate(['/login']);
  }

  /** Chamado quando a API rejeita o token (401). */
  sessaoExpirada(): void {
    if (!this._token()) return;
    this.limpar();
    void this.router.navigate(['/login'], { queryParams: { expirada: 1 } });
  }

  private guardar(token: string, usuario: Usuario): void {
    sessionStorage.setItem(CHAVE_TOKEN, token);
    sessionStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
    this._token.set(token);
    this._usuario.set(usuario);
  }

  private limpar(): void {
    sessionStorage.removeItem(CHAVE_TOKEN);
    sessionStorage.removeItem(CHAVE_USUARIO);
    this._token.set(null);
    this._usuario.set(null);
  }

  private lerToken(): string | null {
    return sessionStorage.getItem(CHAVE_TOKEN);
  }

  private lerUsuario(): Usuario | null {
    const bruto = sessionStorage.getItem(CHAVE_USUARIO);
    if (!bruto) return null;
    try {
      return JSON.parse(bruto) as Usuario;
    } catch {
      return null;
    }
  }
}
