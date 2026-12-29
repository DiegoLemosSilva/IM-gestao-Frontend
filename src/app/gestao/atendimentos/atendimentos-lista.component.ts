import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, debounceTime, forkJoin, of } from 'rxjs';

import {
  Atendimento,
  Formulario,
  Origem,
  STATUS_ATENDIMENTO,
  STATUS_PRIMEIRO_ENVIO,
  StatusAtendimento,
  StatusPrimeiroEnvio,
  TIPOS_ORIGEM,
  rotulo,
} from '../../core/api.models';
import { ApiService, mensagemErro } from '../../core/api.service';
import { TelefoneWhatsappComponent } from '../../core/telefone-whatsapp.component';

@Component({
  selector: 'app-atendimentos-lista',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, TelefoneWhatsappComponent],
  template: `
    <h1>Atendimentos</h1>

    <form class="card toolbar" [formGroup]="form" (ngSubmit)="aplicar()">
      <label class="field grow">
        Nome
        <input type="text" formControlName="nome" />
      </label>
      <label class="field">
        Telefone
        <input type="text" formControlName="telefone" />
      </label>
      <label class="field">
        Status
        <select formControlName="status">
          <option value="">Todos</option>
          @for (item of statusOpcoes; track item) {
            <option [value]="item">{{ statusAtendimento[item] }}</option>
          }
        </select>
      </label>
      <label class="field">
        Primeiro envio
        <select formControlName="statusPrimeiroEnvio">
          <option value="">Todos</option>
          @for (item of envioOpcoes; track item) {
            <option [value]="item">{{ statusEnvio[item] }}</option>
          }
        </select>
      </label>
      <label class="field">
        Tipo de origem
        <select formControlName="tipo">
          <option value="">Todos</option>
          @for (tipo of tiposOrigem; track tipo.chave) {
            <option [value]="tipo.chave">{{ tipo.nome }}</option>
          }
        </select>
      </label>
      <label class="field">
        De
        <input type="date" formControlName="inicio" />
      </label>
      <label class="field">
        Até
        <input type="date" formControlName="fim" />
      </label>
      <button type="submit">Filtrar</button>
      <button type="button" class="secondary" (click)="limpar()">Limpar</button>
    </form>

    @if (erro()) {
      <div class="alert error" role="alert">{{ erro() }}</div>
    }

    <section class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefone</th>
              <th>Status</th>
              <th>Primeiro envio</th>
              <th>Criado em</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (item of itens(); track item.id) {
              <tr>
                <td>{{ item.nome }}</td>
                <td><app-telefone-whatsapp [telefone]="item.telefone" /></td>
                <td><span class="badge" [class]="classeStatus(item.status)">{{ rotuloStatus(item.status) }}</span></td>
                <td><span class="badge" [class]="classeEnvio(item.statusPrimeiroEnvio)">{{ rotuloEnvio(item.statusPrimeiroEnvio) }}</span></td>
                <td>{{ item.criadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td><a [routerLink]="['/atendimentos', item.id]">Abrir</a></td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="muted">
                  {{ carregando() ? 'Carregando...' : 'Nenhum atendimento encontrado.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div class="pager">
        <span class="muted">{{ total() }} registro(s) · página {{ pagina() + 1 }} de {{ totalPaginas() }}</span>
        <div class="botoes">
          <button type="button" class="secondary" [disabled]="pagina() === 0 || carregando()" (click)="buscar(pagina() - 1)">Anterior</button>
          <button type="button" class="secondary" [disabled]="pagina() + 1 >= totalPaginas() || carregando()" (click)="buscar(pagina() + 1)">Próxima</button>
        </div>
      </div>
    </section>
  `,
})
export class AtendimentosListaComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private requisicao?: Subscription;

  protected readonly statusAtendimento = STATUS_ATENDIMENTO;
  protected readonly statusEnvio = STATUS_PRIMEIRO_ENVIO;
  protected readonly statusOpcoes = Object.keys(STATUS_ATENDIMENTO) as StatusAtendimento[];
  protected readonly envioOpcoes = Object.keys(STATUS_PRIMEIRO_ENVIO) as StatusPrimeiroEnvio[];
  protected readonly tiposOrigem = Object.entries(TIPOS_ORIGEM).map(([chave, nome]) => ({ chave, nome }));

  readonly form = this.fb.nonNullable.group({
    nome: '',
    telefone: '',
    status: '',
    statusPrimeiroEnvio: '',
    tipo: '',
    inicio: '',
    fim: '',
  });

  readonly itens = signal<Atendimento[]>([]);
  readonly total = signal(0);
  readonly pagina = signal(0);
  readonly totalPaginas = signal(1);
  readonly carregando = signal(false);
  readonly erro = signal('');
  private readonly tamanho = 20;

  ngOnInit(): void {
    this.buscar(0);
    // Aplica os filtros automaticamente ao mudar qualquer campo.
    this.form.valueChanges
      .pipe(debounceTime(400), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.buscar(0));
  }

  ngOnDestroy(): void {
    this.requisicao?.unsubscribe();
  }

  aplicar(): void {
    this.buscar(0);
  }

  limpar(): void {
    this.form.reset(undefined, { emitEvent: false });
    this.buscar(0);
  }

  buscar(pagina: number): void {
    this.requisicao?.unsubscribe();
    this.carregando.set(true);
    this.erro.set('');
    const { tipo, statusPrimeiroEnvio } = this.form.getRawValue();
    if (tipo || statusPrimeiroEnvio) {
      this.buscarComFiltrosLocais(pagina);
      return;
    }
    this.requisicao = this.api.atendimentos(this.form.getRawValue(), pagina, this.tamanho).subscribe({
      next: resposta => {
        this.itens.set(resposta.content);
        this.total.set(resposta.page.totalElements);
        this.pagina.set(resposta.page.number);
        this.totalPaginas.set(Math.max(1, resposta.page.totalPages));
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e, 'Não foi possível carregar os atendimentos.'));
      },
    });
  }

  /**
   * Filtros por tipo de origem e por primeiro envio feitos no navegador. O tipo cruza os formulários
   * (que informam origem e atendimento) com as origens (que informam o tipo). Não depende de a API
   * aplicar os parâmetros `tipo` e `statusPrimeiroEnvio`.
   */
  private buscarComFiltrosLocais(pagina: number): void {
    // "tipo" e "statusPrimeiroEnvio" são filtrados aqui, sem depender da API aplicá-los.
    const { tipo, statusPrimeiroEnvio, ...demais } = this.form.getRawValue();
    this.requisicao = forkJoin({
      atendimentos: this.api.todosAtendimentos(demais),
      formularios: tipo ? this.api.todosFormularios() : of<Formulario[]>([]),
      origens: tipo ? this.api.origensAdministracao() : of<Origem[]>([]),
    }).subscribe({
      next: ({ atendimentos, formularios, origens }) => {
        const origensDoTipo = new Set(origens.filter(o => o.tipo === tipo).map(o => o.id));
        const ligados = new Set(
          formularios
            .filter(f => f.atendimentoId && f.origemId && origensDoTipo.has(f.origemId))
            .map(f => f.atendimentoId as string),
        );
        const filtrados = atendimentos.filter(
          a =>
            (!statusPrimeiroEnvio || a.statusPrimeiroEnvio === statusPrimeiroEnvio) &&
            (!tipo ||
              ligados.has(a.id) ||
              (Array.isArray(a.formularios) && a.formularios.some(f => f.origem?.tipo === tipo))),
        );
        const totalPaginas = Math.max(1, Math.ceil(filtrados.length / this.tamanho));
        const atual = Math.min(Math.max(pagina, 0), totalPaginas - 1);
        this.itens.set(filtrados.slice(atual * this.tamanho, (atual + 1) * this.tamanho));
        this.total.set(filtrados.length);
        this.pagina.set(atual);
        this.totalPaginas.set(totalPaginas);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e, 'Não foi possível carregar os atendimentos.'));
      },
    });
  }

  protected rotuloStatus(status: string): string {
    return rotulo(STATUS_ATENDIMENTO, status);
  }

  protected rotuloEnvio(status: string): string {
    return rotulo(STATUS_PRIMEIRO_ENVIO, status);
  }

  protected classeStatus(status: StatusAtendimento): string {
    if (status === 'CONCLUIDO') return 'badge ok';
    if (status === 'ENCERRADO') return 'badge';
    if (status === 'EM_ATENDIMENTO') return 'badge info';
    return 'badge warn';
  }

  protected classeEnvio(status: StatusPrimeiroEnvio): string {
    if (status === 'FALHA') return 'badge danger';
    if (status === 'ENTREGUE' || status === 'LIDO') return 'badge ok';
    if (status === 'PENDENTE') return 'badge warn';
    return 'badge info';
  }
}
