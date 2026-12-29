import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';

import { mensagemErro } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <main class="login">
      <form class="card" [formGroup]="form" (ngSubmit)="entrar()" novalidate>
        <h1>IM Gestão</h1>
        <p class="muted">Acesse a área de gestão da consolidação.</p>

        @if (expirada) {
          <div class="alert error" role="alert">Sua sessão expirou. Entre novamente.</div>
        }
        @if (mensagem()) {
          <div class="alert error" role="alert">{{ mensagem() }}</div>
        }

        <label class="field">
          E-mail
          <input type="email" formControlName="email" autocomplete="username" maxlength="254" />
        </label>
        <label class="field">
          Senha
          <input type="password" formControlName="senha" autocomplete="current-password" maxlength="72" />
        </label>

        <div class="row-actions">
          <button type="submit" [disabled]="carregando()">
            {{ carregando() ? 'Entrando...' : 'Entrar' }}
          </button>
        </div>
      </form>
    </main>
  `,
  styles: `
    .login { min-height: 100vh; display: grid; place-items: center; padding: 1rem; }
    form { width: 100%; max-width: 380px; display: flex; flex-direction: column; gap: .9rem; }
    h1 { margin: 0; }
    p { margin: 0; }
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly rota = inject(ActivatedRoute);

  readonly expirada = this.rota.snapshot.queryParamMap.has('expirada');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    senha: ['', [Validators.required, Validators.maxLength(72)]],
  });

  readonly carregando = signal(false);
  readonly mensagem = signal('');

  entrar(): void {
    if (this.carregando()) return;
    this.mensagem.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.mensagem.set('Informe um e-mail válido e a senha.');
      return;
    }

    this.carregando.set(true);
    const { email, senha } = this.form.getRawValue();
    this.auth.entrar(email.trim(), senha)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: () => {
          this.form.controls.senha.reset();
          void this.router.navigate(['/atendimentos']);
        },
        error: (erro: unknown) => {
          this.mensagem.set(
            erro instanceof HttpErrorResponse && erro.status === 401
              ? 'E-mail ou senha inválidos.'
              : mensagemErro(erro, 'Não foi possível entrar. Tente novamente.'),
          );
        },
      });
  }
}
