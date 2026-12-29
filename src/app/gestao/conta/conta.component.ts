import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { PERFIS } from '../../core/api.models';
import { mensagemErro } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-conta',
  imports: [DatePipe, ReactiveFormsModule],
  template: `
    <h1>Minha conta</h1>

    @if (auth.usuario(); as u) {
      <section class="card">
        <h2>Dados</h2>
        <dl class="detalhes">
          <dt>Nome</dt><dd>{{ u.nome }}</dd>
          <dt>E-mail</dt><dd>{{ u.email }}</dd>
          <dt>Perfil</dt><dd>{{ perfis[u.perfil] }}</dd>
          <dt>Criado em</dt><dd>{{ u.criadoEm | date: 'dd/MM/yyyy HH:mm' }}</dd>
        </dl>
      </section>
    }

    <section class="card">
      <h2>Trocar senha</h2>

      @if (erro()) {
        <div class="alert error" role="alert">{{ erro() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="trocar()" class="toolbar">
        <label class="field">
          Senha atual
          <input type="password" formControlName="atual" maxlength="72" autocomplete="current-password" />
        </label>
        <label class="field">
          Nova senha (mín. 8)
          <input type="password" formControlName="nova" maxlength="72" autocomplete="new-password" />
        </label>
        <label class="field">
          Confirmar nova senha
          <input type="password" formControlName="confirmacao" maxlength="72" autocomplete="new-password" />
        </label>
        <button type="submit" [disabled]="salvando()">Alterar senha</button>
      </form>
    </section>
  `,
})
export class ContaComponent {
  protected readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  protected readonly perfis = PERFIS;

  readonly form = this.fb.nonNullable.group({
    atual: ['', [Validators.required, Validators.maxLength(72)]],
    nova: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmacao: ['', Validators.required],
  });

  readonly salvando = signal(false);
  readonly erro = signal('');

  trocar(): void {
    if (this.salvando()) return;
    this.erro.set('');
    const { atual, nova, confirmacao } = this.form.getRawValue();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.erro.set('Informe a senha atual e uma nova senha com no mínimo 8 caracteres.');
      return;
    }
    if (nova !== confirmacao) {
      this.erro.set('A confirmação não confere com a nova senha.');
      return;
    }

    this.salvando.set(true);
    this.auth.trocarSenha(atual, nova)
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        // A troca de senha invalida os tokens anteriores (versão do token): exige novo login.
        next: () => this.auth.sair(),
        error: e => this.erro.set(mensagemErro(e, 'Não foi possível alterar a senha.')),
      });
  }
}
