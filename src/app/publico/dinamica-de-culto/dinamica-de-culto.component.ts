import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Origem, TIPOS_DECISAO, TIPOS_ORIGEM, TipoDecisao, TipoOrigem } from '../../core/api.models';
import { ApiService, mensagemErro } from '../../core/api.service';
import { formatarTelefone as formatar, telefoneValido } from '../compartilhado/telefone';

@Component({
  selector: 'app-dinamica-de-culto',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="publico">
      @if (enviado()) {
        <section class="card">
          <h1>Cadastro recebido</h1>
          <p>Obrigado! Em breve entraremos em contato.</p>
          <div class="row-actions">
            <button type="button" (click)="novoCadastro()">Novo cadastro</button>
          </div>
        </section>
      } @else {
        <form class="card" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <h1>Formulário de decisão</h1>

          @if (erroOrigens()) {
            <div class="alert error" role="alert">
              Não foi possível carregar as origens.
              <button type="button" class="secondary" (click)="carregarOrigens()">Tentar novamente</button>
            </div>
          }
          @if (mensagem()) {
            <div class="alert error" role="alert">{{ mensagem() }}</div>
          }

          <label class="field">
            Nome completo
            <input type="text" formControlName="nome" maxlength="200" autocomplete="name" />
          </label>

          <label class="field">
            Telefone (com DDD)
            <input type="tel" formControlName="telefone" maxlength="40" autocomplete="tel"
                   placeholder="(11) 91234-5678" (input)="formatarTelefone($event)" />
          </label>

          <label class="field">
            Tipo de origem
            <select [value]="tipoOrigem()" (change)="mudarTipo($event)">
              <option value="">Selecione</option>
              @for (tipo of tiposDisponiveis(); track tipo) {
                <option [value]="tipo">{{ tiposOrigem[tipo] }}</option>
              }
            </select>
          </label>

          <label class="field">
            Origem
            <select formControlName="origemId">
              <option value="">Selecione</option>
              @for (origem of origensFiltradas(); track origem.id) {
                <option [value]="origem.id">{{ origem.nome }}</option>
              }
            </select>
          </label>

          <label class="field">
            Decisão
            <select formControlName="tipoDecisao">
              <option value="">Selecione</option>
              @for (decisao of decisoes; track decisao) {
                <option [value]="decisao">{{ tiposDecisao[decisao] }}</option>
              }
            </select>
          </label>

          <div class="row-actions">
            <button type="submit" [disabled]="enviando() || carregandoOrigens()">
              {{ enviando() ? 'Enviando...' : 'Enviar' }}
            </button>
            <a routerLink="/login" class="btn secondary">Área de gestão</a>
          </div>
        </form>
      }
    </main>
  `,
  styles: `
    .publico { max-width: 480px; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
    form { display: flex; flex-direction: column; gap: .9rem; }
    h1 { margin: 0; }
  `,
})
export class DinamicaDeCultoComponent {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);

  protected readonly tiposOrigem = TIPOS_ORIGEM;
  protected readonly tiposDecisao = TIPOS_DECISAO;
  protected readonly decisoes: TipoDecisao[] = ['CONVERSAO', 'RECONCILIACAO'];

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(200)]],
    telefone: ['', [Validators.required, Validators.maxLength(40)]],
    origemId: ['', Validators.required],
    tipoDecisao: ['' as TipoDecisao | '', Validators.required],
  });

  readonly origens = signal<Origem[]>([]);
  readonly tipoOrigem = signal<TipoOrigem | ''>('');
  readonly carregandoOrigens = signal(true);
  readonly erroOrigens = signal(false);
  readonly enviando = signal(false);
  readonly enviado = signal(false);
  readonly mensagem = signal('');

  readonly tiposDisponiveis = computed(() => {
    const presentes = new Set(this.origens().map(origem => origem.tipo));
    return (Object.keys(TIPOS_ORIGEM) as TipoOrigem[]).filter(tipo => presentes.has(tipo));
  });

  readonly origensFiltradas = computed(() =>
    this.origens().filter(origem => !this.tipoOrigem() || origem.tipo === this.tipoOrigem()),
  );

  constructor() {
    this.carregarOrigens();
  }

  carregarOrigens(): void {
    this.carregandoOrigens.set(true);
    this.erroOrigens.set(false);
    this.api.origens()
      .pipe(finalize(() => this.carregandoOrigens.set(false)))
      .subscribe({
        next: origens => this.origens.set(origens.filter(origem => origem.ativa)),
        error: () => {
          this.origens.set([]);
          this.erroOrigens.set(true);
        },
      });
  }

  mudarTipo(evento: Event): void {
    this.tipoOrigem.set((evento.target as HTMLSelectElement).value as TipoOrigem | '');
    this.form.controls.origemId.reset('');
  }

  formatarTelefone(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const formatado = formatar(input.value);
    input.value = formatado;
    this.form.controls.telefone.setValue(formatado);
  }

  enviar(): void {
    if (this.enviando()) return;
    this.mensagem.set('');
    const valor = this.form.getRawValue();
    if (this.form.invalid || !valor.nome.trim() || !telefoneValido(valor.telefone) || !valor.tipoDecisao) {
      this.form.markAllAsTouched();
      this.mensagem.set('Preencha todos os campos corretamente, incluindo o telefone com DDD.');
      return;
    }

    this.enviando.set(true);
    this.api.enviarFormulario({
      nome: valor.nome.trim(),
      telefone: valor.telefone,
      origemId: valor.origemId,
      tipoDecisao: valor.tipoDecisao,
    })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          this.enviado.set(true);
          this.form.reset();
          this.tipoOrigem.set('');
        },
        error: (erro: unknown) =>
          this.mensagem.set(mensagemErro(erro, 'Não foi possível enviar o cadastro. Tente novamente.')),
      });
  }

  novoCadastro(): void {
    this.enviado.set(false);
    this.mensagem.set('');
    this.carregarOrigens();
  }
}
