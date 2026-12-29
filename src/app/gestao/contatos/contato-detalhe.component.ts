import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import {
  Atendimento,
  Contato,
  STATUS_ATENDIMENTO,
  STATUS_PRIMEIRO_ENVIO,
  TentativaPrimeiroDisparo,
  rotulo,
} from '../../core/api.models';
import { ApiService, mensagemErro } from '../../core/api.service';
import { TelefoneWhatsappComponent } from '../../core/telefone-whatsapp.component';

@Component({
  selector: 'app-contato-detalhe',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, TelefoneWhatsappComponent],
  template: `
    <p><a routerLink="/contatos">← Contatos</a></p>

    @if (erro()) {
      <div class="alert error" role="alert">{{ erro() }}</div>
    }
    @if (sucesso()) {
      <div class="alert success" role="status">{{ sucesso() }}</div>
    }

    @if (carregando()) {
      <p class="muted">Carregando...</p>
    } @else if (contato(); as c) {
      <h1>{{ c.nome }}</h1>

      <section class="card">
        <h2>Dados do contato</h2>
        <dl class="detalhes">
          <dt>Telefone</dt><dd><app-telefone-whatsapp [telefone]="c.telefone" /></dd>
          <dt>Cadastro</dt><dd>{{ c.origemCadastro }}</dd>
          <dt>Criado em</dt><dd>{{ c.criadoEm | date: 'dd/MM/yyyy HH:mm' }}</dd>
          <dt>Atualizado em</dt><dd>{{ c.atualizadoEm | date: 'dd/MM/yyyy HH:mm' }}</dd>
        </dl>

        <form [formGroup]="form" (ngSubmit)="salvar()" class="toolbar" style="margin-top: 1rem">
          <label class="field grow">
            Nome
            <input type="text" formControlName="nome" maxlength="200" />
          </label>
          <label class="field">
            Telefone
            <input type="text" formControlName="telefone" maxlength="40" />
          </label>
          <label class="field" style="flex-direction: row; align-items: center; gap: .5rem; min-width: 0">
            <input type="checkbox" formControlName="autorizacaoContato" style="width: auto" />
            Autoriza contato
          </label>
          <button type="submit" [disabled]="salvando()">Salvar</button>
        </form>
      </section>

      <section class="card">
        <h2>Atendimentos</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Status</th><th>Primeiro envio</th><th>Criado em</th><th></th></tr>
            </thead>
            <tbody>
              @for (a of atendimentos(); track a.id) {
                <tr>
                  <td>{{ rotuloStatus(a.status) }}</td>
                  <td>{{ rotuloEnvio(a.statusPrimeiroEnvio) }}</td>
                  <td>{{ a.criadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td><a [routerLink]="['/atendimentos', a.id]">Abrir</a></td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="muted">Nenhum atendimento.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h2>Tentativas de primeiro disparo</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Status</th><th>Iniciado</th><th>Concluído</th><th>Falhou</th><th>Detalhe</th></tr>
            </thead>
            <tbody>
              @for (t of tentativas(); track t.id) {
                <tr>
                  <td>{{ rotuloEnvio(t.status) }}</td>
                  <td>{{ t.iniciadoEm ? (t.iniciadoEm | date: 'dd/MM/yyyy HH:mm') : '—' }}</td>
                  <td>{{ t.concluidoEm ? (t.concluidoEm | date: 'dd/MM/yyyy HH:mm') : '—' }}</td>
                  <td>{{ t.falhouEm ? (t.falhouEm | date: 'dd/MM/yyyy HH:mm') : '—' }}</td>
                  <td>{{ t.descricaoFalhaSimplificada || '—' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="muted">Nenhuma tentativa registrada.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
  `,
})
export class ContatoDetalheComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);

  readonly id = input.required<string>();

  readonly contato = signal<Contato | null>(null);
  readonly atendimentos = signal<Atendimento[]>([]);
  readonly tentativas = signal<TentativaPrimeiroDisparo[]>([]);
  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly erro = signal('');
  readonly sucesso = signal('');

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(200)]],
    telefone: ['', [Validators.required, Validators.maxLength(40)]],
    autorizacaoContato: false,
  });

  ngOnInit(): void {
    const id = this.id();
    this.api.contato(id)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: c => this.definir(c),
        error: e => this.erro.set(mensagemErro(e, 'Não foi possível carregar o contato.')),
      });
    this.api.atendimentosDoContato(id).subscribe({
      next: lista => this.atendimentos.set(lista),
      error: e => this.erro.set(mensagemErro(e, 'Não foi possível carregar os atendimentos.')),
    });
    this.api.tentativasPrimeiroDisparo(id).subscribe({
      next: lista => this.tentativas.set(lista),
      error: e => this.erro.set(mensagemErro(e, 'Não foi possível carregar as tentativas de disparo.')),
    });
  }

  protected rotuloStatus(valor: string): string {
    return rotulo(STATUS_ATENDIMENTO, valor);
  }

  protected rotuloEnvio(valor: string): string {
    return rotulo(STATUS_PRIMEIRO_ENVIO, valor);
  }

  salvar(): void {
    if (this.salvando()) return;
    this.erro.set('');
    this.sucesso.set('');
    if (this.form.invalid || !this.form.controls.nome.value.trim()) {
      this.form.markAllAsTouched();
      this.erro.set('Informe nome e telefone.');
      return;
    }
    const valor = this.form.getRawValue();
    this.salvando.set(true);
    this.api.atualizarContato(this.id(), { ...valor, nome: valor.nome.trim() })
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: c => {
          this.definir(c);
          this.sucesso.set('Contato atualizado.');
        },
        error: e => this.erro.set(mensagemErro(e)),
      });
  }

  private definir(c: Contato): void {
    this.contato.set(c);
    this.form.reset({ nome: c.nome, telefone: c.telefone, autorizacaoContato: c.autorizacaoContato });
  }
}
