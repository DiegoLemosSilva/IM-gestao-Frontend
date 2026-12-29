import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { Contato } from '../../core/api.models';
import { ApiService, mensagemErro } from '../../core/api.service';
import { TelefoneWhatsappComponent } from '../../core/telefone-whatsapp.component';

@Component({
  selector: 'app-contatos-lista',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, TelefoneWhatsappComponent],
  template: `
    <h1>Contatos</h1>

    <form class="card toolbar" [formGroup]="form" (ngSubmit)="buscar(0)">
      <label class="field grow">
        Nome
        <input type="text" formControlName="nome" />
      </label>
      <label class="field">
        Telefone
        <input type="text" formControlName="telefone" />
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
              <th>Autoriza contato</th>
              <th>Cadastro</th>
              <th>Criado em</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (item of itens(); track item.id) {
              <tr>
                <td>{{ item.nome }}</td>
                <td><app-telefone-whatsapp [telefone]="item.telefone" /></td>
                <td>
                  <span class="badge" [class.ok]="item.autorizacaoContato" [class.danger]="!item.autorizacaoContato">
                    {{ item.autorizacaoContato ? 'Sim' : 'Não' }}
                  </span>
                </td>
                <td>{{ item.origemCadastro }}</td>
                <td>{{ item.criadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td><a [routerLink]="['/contatos', item.id]">Abrir</a></td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="muted">{{ carregando() ? 'Carregando...' : 'Nenhum contato encontrado.' }}</td>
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
export class ContatosListaComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private requisicao?: Subscription;

  readonly form = this.fb.nonNullable.group({ nome: '', telefone: '' });

  readonly itens = signal<Contato[]>([]);
  readonly total = signal(0);
  readonly pagina = signal(0);
  readonly totalPaginas = signal(1);
  readonly carregando = signal(false);
  readonly erro = signal('');
  private readonly tamanho = 20;

  ngOnInit(): void {
    this.buscar(0);
  }

  ngOnDestroy(): void {
    this.requisicao?.unsubscribe();
  }

  limpar(): void {
    this.form.reset();
    this.buscar(0);
  }

  buscar(pagina: number): void {
    this.requisicao?.unsubscribe();
    this.carregando.set(true);
    this.erro.set('');
    const { nome, telefone } = this.form.getRawValue();
    this.requisicao = this.api.contatos(nome, telefone, pagina, this.tamanho).subscribe({
      next: resposta => {
        this.itens.set(resposta.content);
        this.total.set(resposta.page.totalElements);
        this.pagina.set(resposta.page.number);
        this.totalPaginas.set(Math.max(1, resposta.page.totalPages));
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e, 'Não foi possível carregar os contatos.'));
      },
    });
  }
}
