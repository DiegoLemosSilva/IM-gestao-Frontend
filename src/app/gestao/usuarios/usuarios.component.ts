import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { PERFIS, PerfilUsuario, Usuario } from '../../core/api.models';
import { ApiService, mensagemErro } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-usuarios',
  imports: [DatePipe, ReactiveFormsModule],
  template: `
    <h1>Usuários</h1>

    @if (erro()) {
      <div class="alert error" role="alert">{{ erro() }}</div>
    }
    @if (sucesso()) {
      <div class="alert success" role="status">{{ sucesso() }}</div>
    }

    <section class="card">
      <h2>Novo usuário</h2>
      <form [formGroup]="form" (ngSubmit)="cadastrar()" class="toolbar">
        <label class="field grow">
          Nome
          <input type="text" formControlName="nome" maxlength="150" />
        </label>
        <label class="field grow">
          E-mail
          <input type="email" formControlName="email" maxlength="254" autocomplete="off" />
        </label>
        <label class="field">
          Senha (mín. 8)
          <input type="password" formControlName="senha" maxlength="72" autocomplete="new-password" />
        </label>
        <label class="field">
          Perfil
          <select formControlName="perfil">
            @for (p of perfilOpcoes; track p) {
              <option [value]="p">{{ perfis[p] }}</option>
            }
          </select>
        </label>
        <button type="submit" [disabled]="salvando()">Cadastrar</button>
      </form>
    </section>

    <section class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Situação</th><th>Criado em</th><th></th></tr>
          </thead>
          <tbody>
            @for (u of itens(); track u.id) {
              <tr>
                <td>{{ u.nome }}</td>
                <td>{{ u.email }}</td>
                <td>{{ perfis[u.perfil] }}</td>
                <td><span class="badge" [class.ok]="u.ativo" [class.danger]="!u.ativo">{{ u.ativo ? 'Ativo' : 'Inativo' }}</span></td>
                <td>{{ u.criadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>
                  @if (u.id !== auth.usuario()?.id) {
                    <button type="button" class="secondary" [disabled]="salvando()" (click)="alternar(u)">
                      {{ u.ativo ? 'Desativar' : 'Ativar' }}
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="muted">{{ carregando() ? 'Carregando...' : 'Nenhum usuário.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>

      <div class="pager">
        <span class="muted">{{ total() }} registro(s) · página {{ pagina() + 1 }} de {{ totalPaginas() }}</span>
        <div class="botoes">
          <button type="button" class="secondary" [disabled]="pagina() === 0 || carregando()" (click)="carregar(pagina() - 1)">Anterior</button>
          <button type="button" class="secondary" [disabled]="pagina() + 1 >= totalPaginas() || carregando()" (click)="carregar(pagina() + 1)">Próxima</button>
        </div>
      </div>
    </section>
  `,
})
export class UsuariosComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  protected readonly auth = inject(AuthService);

  protected readonly perfis = PERFIS;
  protected readonly perfilOpcoes = Object.keys(PERFIS) as PerfilUsuario[];

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    senha: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    perfil: ['USUARIO' as PerfilUsuario, Validators.required],
  });

  readonly itens = signal<Usuario[]>([]);
  readonly total = signal(0);
  readonly pagina = signal(0);
  readonly totalPaginas = signal(1);
  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal('');
  readonly sucesso = signal('');
  private readonly tamanho = 20;

  ngOnInit(): void {
    this.carregar(0);
  }

  carregar(pagina: number): void {
    this.carregando.set(true);
    this.api.usuarios(pagina, this.tamanho)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: r => {
          this.itens.set(r.content);
          this.total.set(r.page.totalElements);
          this.pagina.set(r.page.number);
          this.totalPaginas.set(Math.max(1, r.page.totalPages));
        },
        error: e => this.erro.set(mensagemErro(e, 'Não foi possível carregar os usuários.')),
      });
  }

  cadastrar(): void {
    if (this.salvando()) return;
    this.erro.set('');
    this.sucesso.set('');
    if (this.form.invalid || !this.form.controls.nome.value.trim()) {
      this.form.markAllAsTouched();
      this.erro.set('Preencha nome, e-mail válido, senha (mínimo 8 caracteres) e perfil.');
      return;
    }
    const valor = this.form.getRawValue();
    this.salvando.set(true);
    this.api.cadastrarUsuario({ ...valor, nome: valor.nome.trim(), email: valor.email.trim() })
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => {
          this.form.reset({ nome: '', email: '', senha: '', perfil: 'USUARIO' });
          this.sucesso.set('Usuário cadastrado.');
          this.carregar(0);
        },
        error: e => this.erro.set(mensagemErro(e)),
      });
  }

  alternar(usuario: Usuario): void {
    if (this.salvando()) return;
    this.erro.set('');
    this.sucesso.set('');
    this.salvando.set(true);
    this.api.alterarUsuarioAtivo(usuario.id, !usuario.ativo)
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => {
          this.sucesso.set(usuario.ativo ? 'Usuário desativado.' : 'Usuário ativado.');
          this.carregar(this.pagina());
        },
        error: e => this.erro.set(mensagemErro(e)),
      });
  }
}
