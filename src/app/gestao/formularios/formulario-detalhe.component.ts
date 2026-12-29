import { DatePipe, JsonPipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import {
  Formulario,
  Origem,
  STATUS_TRIAGEM,
  TIPOS_DECISAO,
  TIPOS_ORIGEM,
  TipoDecisao,
  rotulo,
} from '../../core/api.models';
import { ApiService, mensagemErro } from '../../core/api.service';

@Component({
  selector: 'app-formulario-detalhe',
  imports: [DatePipe, JsonPipe, ReactiveFormsModule, RouterLink],
  template: `
    <p><a routerLink="/formularios">← Formulários</a></p>

    @if (erro()) {
      <div class="alert error" role="alert">{{ erro() }}</div>
    }
    @if (sucesso()) {
      <div class="alert success" role="status">{{ sucesso() }}</div>
    }

    @if (carregando()) {
      <p class="muted">Carregando...</p>
    } @else if (formulario(); as f) {
      <h1>Formulário</h1>

      <section class="card">
        <h2>Resumo</h2>
        <dl class="detalhes">
          <dt>Triagem</dt><dd>{{ rotuloTriagem(f.statusTriagem) }}</dd>
          <dt>Decisão</dt><dd>{{ rotuloDecisao(f.tipoDecisao) }}</dd>
          <dt>Recebido em</dt><dd>{{ f.importadoEm | date: 'dd/MM/yyyy HH:mm' }}</dd>
          <dt>Data original</dt><dd>{{ f.dataOriginal ? (f.dataOriginal | date: 'dd/MM/yyyy HH:mm') : '—' }}</dd>
          <dt>Recorrente</dt><dd>{{ f.recorrente ? 'Sim' : 'Não' }}</dd>
          <dt>Autoriza contato</dt><dd>{{ f.autorizacaoContato ? 'Sim' : 'Não' }}</dd>
          @if (f.contatoId) {
            <dt>Contato</dt><dd><a [routerLink]="['/contatos', f.contatoId]">Ver contato</a></dd>
          }
          @if (f.atendimentoId) {
            <dt>Atendimento</dt><dd><a [routerLink]="['/atendimentos', f.atendimentoId]">Ver atendimento</a></dd>
          }
        </dl>
        <div class="row-actions">
          <button type="button" class="secondary" [disabled]="salvando()" (click)="reprocessar()">Reprocessar</button>
        </div>
      </section>

      <section class="card">
        <h2>Corrigir dados</h2>
        <form [formGroup]="form" (ngSubmit)="corrigir()" class="toolbar">
          <label class="field grow">
            Nome
            <input type="text" formControlName="nome" maxlength="200" />
          </label>
          <label class="field">
            Telefone
            <input type="text" formControlName="telefone" maxlength="40" />
          </label>
          <label class="field">
            Origem
            <select formControlName="origemId">
              <option value="">Selecione</option>
              @for (origem of origens(); track origem.id) {
                <option [value]="origem.id">{{ origem.nome }} ({{ tipoOrigem(origem.tipo) }})</option>
              }
            </select>
          </label>
          <label class="field">
            Decisão
            <select formControlName="tipoDecisao">
              <option value="">Selecione</option>
              @for (d of decisoes; track d) {
                <option [value]="d">{{ tiposDecisao[d] }}</option>
              }
            </select>
          </label>
          <label class="field" style="flex-direction: row; align-items: center; gap: .5rem; min-width: 0">
            <input type="checkbox" formControlName="autorizacaoContato" style="width: auto" />
            Autoriza contato
          </label>
          <button type="submit" [disabled]="salvando()">Salvar correção</button>
        </form>
      </section>

      <section class="card">
        <h2>Dados originais</h2>
        <pre>{{ f.dadosOriginais | json }}</pre>
      </section>

      @if (f.dadosCorrigidos) {
        <section class="card">
          <h2>Dados corrigidos</h2>
          <pre>{{ f.dadosCorrigidos | json }}</pre>
        </section>
      }
    }
  `,
  styles: `pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-size: .85rem; }`,
})
export class FormularioDetalheComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);

  readonly id = input.required<string>();

  protected readonly tiposDecisao = TIPOS_DECISAO;
  protected readonly decisoes: TipoDecisao[] = ['CONVERSAO', 'RECONCILIACAO'];

  readonly formulario = signal<Formulario | null>(null);
  readonly origens = signal<Origem[]>([]);
  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly erro = signal('');
  readonly sucesso = signal('');

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(200)]],
    telefone: ['', [Validators.required, Validators.maxLength(40)]],
    origemId: ['', Validators.required],
    tipoDecisao: ['' as TipoDecisao | '', Validators.required],
    autorizacaoContato: false,
  });

  ngOnInit(): void {
    this.api.origensAdministracao().subscribe({
      next: lista => this.origens.set(lista),
      error: () => this.api.origens().subscribe({ next: lista => this.origens.set(lista) }),
    });
    this.api.formulario(this.id())
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: f => this.definir(f),
        error: e => this.erro.set(mensagemErro(e, 'Não foi possível carregar o formulário.')),
      });
  }

  protected rotuloTriagem(valor: string): string {
    return rotulo(STATUS_TRIAGEM, valor);
  }

  protected rotuloDecisao(valor: string | null): string {
    return rotulo(TIPOS_DECISAO, valor);
  }

  protected tipoOrigem(valor: string): string {
    return rotulo(TIPOS_ORIGEM, valor);
  }

  corrigir(): void {
    if (this.salvando()) return;
    this.erro.set('');
    this.sucesso.set('');
    const valor = this.form.getRawValue();
    if (this.form.invalid || !valor.nome.trim() || !valor.tipoDecisao) {
      this.form.markAllAsTouched();
      this.erro.set('Preencha nome, telefone, origem e decisão.');
      return;
    }
    this.salvando.set(true);
    this.api.corrigirFormulario(this.id(), {
      nome: valor.nome.trim(),
      telefone: valor.telefone,
      origemId: valor.origemId,
      tipoDecisao: valor.tipoDecisao,
      autorizacaoContato: valor.autorizacaoContato,
    })
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: f => {
          this.definir(f);
          this.sucesso.set('Formulário corrigido.');
        },
        error: e => this.erro.set(mensagemErro(e)),
      });
  }

  reprocessar(): void {
    if (this.salvando()) return;
    this.erro.set('');
    this.sucesso.set('');
    this.salvando.set(true);
    this.api.reprocessarFormulario(this.id())
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: f => {
          this.definir(f);
          this.sucesso.set('Formulário reprocessado.');
        },
        error: e => this.erro.set(mensagemErro(e)),
      });
  }

  private definir(f: Formulario): void {
    this.formulario.set(f);
    const dados = (f.dadosCorrigidos ?? f.dadosOriginais ?? {}) as Record<string, unknown>;
    const texto = (chave: string): string => (typeof dados[chave] === 'string' ? (dados[chave] as string) : '');
    this.form.reset({
      nome: texto('nome'),
      telefone: texto('telefone'),
      origemId: f.origemId ?? '',
      tipoDecisao: f.tipoDecisao ?? '',
      autorizacaoContato: f.autorizacaoContato,
    });
  }
}
