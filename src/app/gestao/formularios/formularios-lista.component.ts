import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, finalize } from 'rxjs';

import { Formulario, STATUS_TRIAGEM, StatusTriagem, TIPOS_DECISAO, rotulo } from '../../core/api.models';
import { ApiService, mensagemErro } from '../../core/api.service';

@Component({
  selector: 'app-formularios-lista',
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
    <h1>Formulários</h1>

    <section class="card toolbar">
      <label class="field">
        Triagem
        <select [ngModel]="status()" (ngModelChange)="mudarStatus($event)">
          <option value="">Todas</option>
          @for (item of statusOpcoes; track item) {
            <option [value]="item">{{ statusTriagem[item] }}</option>
          }
        </select>
      </label>
      <label class="field grow">
        Importar planilha Excel
        <input type="file" accept=".xlsx,.xls" (change)="selecionarArquivo($event)" />
      </label>
      <button type="button" [disabled]="!arquivo || importando()" (click)="importar()">
        {{ importando() ? 'Importando...' : 'Importar' }}
      </button>
    </section>

    @if (erro()) {
      <div class="alert error" role="alert">{{ erro() }}</div>
    }
    @if (sucesso()) {
      <div class="alert success" role="status">{{ sucesso() }}</div>
    }

    <section class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Recebido em</th>
              <th>Decisão</th>
              <th>Triagem</th>
              <th>Recorrente</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (item of itens(); track item.id) {
              <tr>
                <td>{{ item.importadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ rotuloDecisao(item.tipoDecisao) }}</td>
                <td>
                  <span class="badge" [class.ok]="item.statusTriagem === 'VINCULADO'"
                        [class.warn]="item.statusTriagem === 'PENDENTE'"
                        [class.danger]="item.statusTriagem !== 'VINCULADO' && item.statusTriagem !== 'PENDENTE'">
                    {{ rotuloTriagem(item.statusTriagem) }}
                  </span>
                </td>
                <td>{{ item.recorrente ? 'Sim' : 'Não' }}</td>
                <td><a [routerLink]="['/formularios', item.id]">Abrir</a></td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="muted">{{ carregando() ? 'Carregando...' : 'Nenhum formulário encontrado.' }}</td>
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
export class FormulariosListaComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private requisicao?: Subscription;

  protected readonly statusTriagem = STATUS_TRIAGEM;
  protected readonly statusOpcoes = Object.keys(STATUS_TRIAGEM) as StatusTriagem[];

  readonly status = signal<StatusTriagem | ''>('');
  readonly itens = signal<Formulario[]>([]);
  readonly total = signal(0);
  readonly pagina = signal(0);
  readonly totalPaginas = signal(1);
  readonly carregando = signal(false);
  readonly importando = signal(false);
  readonly erro = signal('');
  readonly sucesso = signal('');
  arquivo: File | null = null;
  private readonly tamanho = 20;

  ngOnInit(): void {
    this.buscar(0);
  }

  ngOnDestroy(): void {
    this.requisicao?.unsubscribe();
  }

  mudarStatus(valor: StatusTriagem | ''): void {
    this.status.set(valor);
    this.buscar(0);
  }

  selecionarArquivo(evento: Event): void {
    this.arquivo = (evento.target as HTMLInputElement).files?.[0] ?? null;
  }

  importar(): void {
    if (!this.arquivo || this.importando()) return;
    this.erro.set('');
    this.sucesso.set('');
    this.importando.set(true);
    this.api.importarFormularios(this.arquivo)
      .pipe(finalize(() => this.importando.set(false)))
      .subscribe({
        next: () => {
          this.sucesso.set('Planilha importada com sucesso.');
          this.arquivo = null;
          this.buscar(0);
        },
        error: e => this.erro.set(mensagemErro(e, 'Não foi possível importar a planilha.')),
      });
  }

  buscar(pagina: number): void {
    this.requisicao?.unsubscribe();
    this.carregando.set(true);
    this.erro.set('');
    this.requisicao = this.api.formularios(this.status(), pagina, this.tamanho).subscribe({
      next: resposta => {
        this.itens.set(resposta.content);
        this.total.set(resposta.page.totalElements);
        this.pagina.set(resposta.page.number);
        this.totalPaginas.set(Math.max(1, resposta.page.totalPages));
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e, 'Não foi possível carregar os formulários.'));
      },
    });
  }

  protected rotuloTriagem(valor: string): string {
    return rotulo(STATUS_TRIAGEM, valor);
  }

  protected rotuloDecisao(valor: string | null): string {
    return rotulo(TIPOS_DECISAO, valor);
  }
}
