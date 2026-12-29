import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { Origem, TIPOS_ORIGEM, TipoOrigem } from '../../core/api.models';
import { ApiService, mensagemErro } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-origens',
  imports: [ReactiveFormsModule],
  template: `
    <h1>Origens</h1>

    @if (erro()) {
      <div class="alert error" role="alert">{{ erro() }}</div>
    }
    @if (sucesso()) {
      <div class="alert success" role="status">{{ sucesso() }}</div>
    }

    <section class="card">
      <h2>Nova origem</h2>
      <form [formGroup]="form" (ngSubmit)="cadastrar()" class="toolbar">
        <label class="field grow">
          Nome
          <input type="text" formControlName="nome" maxlength="200" />
        </label>
        <label class="field">
          Tipo
          <select formControlName="tipo">
            @for (tipo of tipos; track tipo.chave) {
              <option [value]="tipo.chave">{{ tipo.nome }}</option>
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
            <tr><th>Nome</th><th>Tipo</th><th>Situação</th><th></th></tr>
          </thead>
          <tbody>
            @for (origem of origens(); track origem.id) {
              <tr>
                <td>
                  @if (editandoId() === origem.id) {
                    <input type="text" [value]="nomeEdicao()" maxlength="200"
                           (input)="nomeEdicao.set($any($event.target).value)" />
                  } @else {
                    {{ origem.nome }}
                  }
                </td>
                <td>{{ tiposOrigem[origem.tipo] }}</td>
                <td>
                  <span class="badge" [class.ok]="origem.ativa">{{ origem.ativa ? 'Ativa' : 'Inativa' }}</span>
                </td>
                <td>
                  @if (auth.ehAdmin()) {
                    <div class="row-actions" style="margin-top: 0">
                      @if (editandoId() === origem.id) {
                        <button type="button" [disabled]="salvando()" (click)="salvarNome(origem)">Salvar</button>
                        <button type="button" class="secondary" (click)="editandoId.set(null)">Cancelar</button>
                      } @else {
                        <button type="button" class="secondary" (click)="editar(origem)">Renomear</button>
                        <button type="button" class="secondary" [disabled]="salvando()" (click)="alternar(origem)">
                          {{ origem.ativa ? 'Desativar' : 'Ativar' }}
                        </button>
                      }
                    </div>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="muted">{{ carregando() ? 'Carregando...' : 'Nenhuma origem cadastrada.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class OrigensComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  protected readonly auth = inject(AuthService);

  protected readonly tiposOrigem = TIPOS_ORIGEM;
  protected readonly tipos = Object.entries(TIPOS_ORIGEM).map(([chave, nome]) => ({ chave, nome }));

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(200)]],
    tipo: ['CULTO' as TipoOrigem, Validators.required],
  });

  readonly origens = signal<Origem[]>([]);
  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly erro = signal('');
  readonly sucesso = signal('');
  readonly editandoId = signal<string | null>(null);
  readonly nomeEdicao = signal('');

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.api.origensAdministracao()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: lista => this.origens.set(lista),
        error: e => this.erro.set(mensagemErro(e, 'Não foi possível carregar as origens.')),
      });
  }

  cadastrar(): void {
    if (this.salvando()) return;
    const { nome, tipo } = this.form.getRawValue();
    if (this.form.invalid || !nome.trim()) {
      this.form.markAllAsTouched();
      this.erro.set('Informe o nome da origem.');
      return;
    }
    this.executar(this.api.cadastrarOrigem(nome.trim(), tipo), 'Origem cadastrada.', () => this.form.controls.nome.reset(''));
  }

  editar(origem: Origem): void {
    this.editandoId.set(origem.id);
    this.nomeEdicao.set(origem.nome);
  }

  salvarNome(origem: Origem): void {
    const nome = this.nomeEdicao().trim();
    if (!nome) {
      this.erro.set('Informe o nome da origem.');
      return;
    }
    this.executar(this.api.renomearOrigem(origem.id, nome), 'Origem renomeada.', () => this.editandoId.set(null));
  }

  alternar(origem: Origem): void {
    this.executar(
      this.api.alterarOrigemAtiva(origem.id, !origem.ativa),
      origem.ativa ? 'Origem desativada.' : 'Origem ativada.',
    );
  }

  private executar(chamada: ReturnType<ApiService['cadastrarOrigem']>, mensagem: string, aoConcluir?: () => void): void {
    this.erro.set('');
    this.sucesso.set('');
    this.salvando.set(true);
    chamada.pipe(finalize(() => this.salvando.set(false))).subscribe({
      next: () => {
        aoConcluir?.();
        this.sucesso.set(mensagem);
        this.carregar();
      },
      error: e => this.erro.set(mensagemErro(e)),
    });
  }
}
