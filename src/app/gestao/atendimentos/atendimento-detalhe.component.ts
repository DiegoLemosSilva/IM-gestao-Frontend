import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import {
  Atendimento,
  STATUS_ATENDIMENTO,
  STATUS_PRIMEIRO_ENVIO,
  STATUS_TRIAGEM,
  StatusAtendimento,
  TIPOS_DECISAO,
  TIPOS_ORIGEM,
  rotulo,
} from '../../core/api.models';
import { ApiService, mensagemErro } from '../../core/api.service';
import { TelefoneWhatsappComponent } from '../../core/telefone-whatsapp.component';

@Component({
  selector: 'app-atendimento-detalhe',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, TelefoneWhatsappComponent],
  template: `
    <p><a routerLink="/atendimentos">← Atendimentos</a></p>

    @if (erro()) {
      <div class="alert error" role="alert">{{ erro() }}</div>
    }
    @if (sucesso()) {
      <div class="alert success" role="status">{{ sucesso() }}</div>
    }

    @if (carregando()) {
      <p class="muted">Carregando...</p>
    } @else if (atendimento(); as a) {
      <h1>{{ a.nome }}</h1>

      <section class="card">
        <h2>Dados do atendimento</h2>
        <dl class="detalhes">
          <dt>Telefone</dt><dd><app-telefone-whatsapp [telefone]="a.telefone" /></dd>
          <dt>Contato</dt><dd><a [routerLink]="['/contatos', a.contatoId]">Ver contato</a></dd>
          <dt>Status</dt><dd><span class="badge info">{{ rotuloStatus(a.status) }}</span></dd>
          <dt>Primeiro envio</dt><dd>{{ rotuloEnvio(a.statusPrimeiroEnvio) }}</dd>
          @if (a.descricaoFalhaSimplificada) {
            <dt>Falha</dt><dd>{{ a.descricaoFalhaSimplificada }}</dd>
          }
          @if (a.orientacaoFalha) {
            <dt>Orientação</dt><dd>{{ a.orientacaoFalha }}</dd>
          }
          <dt>Criado em</dt><dd>{{ a.criadoEm | date: 'dd/MM/yyyy HH:mm' }}</dd>
          <dt>Atualizado em</dt><dd>{{ a.atualizadoEm | date: 'dd/MM/yyyy HH:mm' }}</dd>
          @if (a.iniciadoManualmente) {
            <dt>Início manual</dt>
            <dd>{{ a.iniciadoManualmenteEm | date: 'dd/MM/yyyy HH:mm' }} — {{ a.iniciadoManualmenteMotivo }}</dd>
          }
          @if (a.encerradoEm) {
            <dt>Encerrado em</dt><dd>{{ a.encerradoEm | date: 'dd/MM/yyyy HH:mm' }}</dd>
          }
          @if (a.motivoFinalizacao) {
            <dt>Motivo</dt><dd>{{ a.motivoFinalizacao }}</dd>
          }
        </dl>
      </section>

      <section class="card">
        <h2>Linha do tempo</h2>
        <dl class="detalhes">
          <dt>Aceito</dt><dd>{{ a.aceitoEm ? (a.aceitoEm | date: 'dd/MM/yyyy HH:mm') : '—' }}</dd>
          <dt>Enviado</dt><dd>{{ a.primeiroEnvioEm ? (a.primeiroEnvioEm | date: 'dd/MM/yyyy HH:mm') : '—' }}</dd>
          <dt>Entregue</dt><dd>{{ a.primeiraEntregaEm ? (a.primeiraEntregaEm | date: 'dd/MM/yyyy HH:mm') : '—' }}</dd>
          <dt>Lido</dt><dd>{{ a.primeiraLeituraEm ? (a.primeiraLeituraEm | date: 'dd/MM/yyyy HH:mm') : '—' }}</dd>
          <dt>Respondido</dt><dd>{{ a.primeiraRespostaEm ? (a.primeiraRespostaEm | date: 'dd/MM/yyyy HH:mm') : '—' }}</dd>
        </dl>
      </section>

      @if (temFormularios(a)) {
      <section class="card">
        <h2>Formulários vinculados</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Origem</th><th>Decisão</th><th>Triagem</th><th>Recebido em</th><th></th></tr>
            </thead>
            <tbody>
              @for (f of a.formularios; track f.id) {
                <tr>
                  <td>{{ f.origem ? f.origem.nome + ' (' + rotuloTipo(f.origem.tipo) + ')' : '—' }}</td>
                  <td>{{ rotuloDecisao(f.tipoDecisao) }}</td>
                  <td>{{ rotuloTriagem(f.statusTriagem) }}{{ f.recorrente ? ' · recorrente' : '' }}</td>
                  <td>{{ f.importadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td><a [routerLink]="['/formularios', f.id]">Abrir</a></td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="muted">Nenhum formulário vinculado.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>
      }

      <section class="card">
        <h2>Alterar status</h2>
        <form [formGroup]="statusForm" (ngSubmit)="alterarStatus()" class="toolbar">
          <label class="field">
            Novo status
            <select formControlName="status">
              @for (item of statusOpcoes; track item) {
                <option [value]="item">{{ statusAtendimento[item] }}</option>
              }
            </select>
          </label>
          <label class="field grow">
            Motivo (opcional)
            <input type="text" formControlName="motivo" maxlength="500" />
          </label>
          <button type="submit" [disabled]="salvando()">Salvar status</button>
        </form>
      </section>

      @if (podeIniciarManual()) {
        <section class="card">
          <h2>Iniciar atendimento manualmente</h2>
          <p class="muted">Use quando o primeiro disparo automático não puder ser concluído.</p>
          <form [formGroup]="manualForm" (ngSubmit)="iniciarManual()" class="toolbar">
            <label class="field grow">
              Motivo
              <input type="text" formControlName="motivo" maxlength="500" />
            </label>
            <label class="field" style="flex-direction: row; align-items: center; gap: .5rem; min-width: 0">
              <input type="checkbox" formControlName="confirmado" style="width: auto" />
              Confirmo o início manual
            </label>
            <button type="submit" [disabled]="salvando()">Iniciar</button>
          </form>
        </section>
      }
    }
  `,
})
export class AtendimentoDetalheComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);

  /** Preenchido pelo roteador (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly statusAtendimento = STATUS_ATENDIMENTO;
  protected readonly statusOpcoes = Object.keys(STATUS_ATENDIMENTO) as StatusAtendimento[];

  readonly atendimento = signal<Atendimento | null>(null);
  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly erro = signal('');
  readonly sucesso = signal('');

  readonly podeIniciarManual = computed(() => {
    const a = this.atendimento();
    return !!a && !a.iniciadoManualmente && a.status !== 'CONCLUIDO' && a.status !== 'ENCERRADO';
  });

  readonly statusForm = this.fb.nonNullable.group({
    status: ['AGUARDANDO_CONTATO' as StatusAtendimento, Validators.required],
    motivo: ['', Validators.maxLength(500)],
  });

  readonly manualForm = this.fb.nonNullable.group({
    motivo: ['', [Validators.required, Validators.maxLength(500)]],
    confirmado: [false, Validators.requiredTrue],
  });

  ngOnInit(): void {
    this.carregar();
  }

  protected temFormularios(a: Atendimento): boolean {
    return Array.isArray(a.formularios) && a.formularios.length > 0;
  }

  protected rotuloStatus(valor: string): string {
    return rotulo(STATUS_ATENDIMENTO, valor);
  }

  protected rotuloEnvio(valor: string): string {
    return rotulo(STATUS_PRIMEIRO_ENVIO, valor);
  }

  protected rotuloTriagem(valor: string): string {
    return rotulo(STATUS_TRIAGEM, valor);
  }

  protected rotuloTipo(valor: string): string {
    return rotulo(TIPOS_ORIGEM, valor);
  }

  protected rotuloDecisao(valor: string | null): string {
    return rotulo(TIPOS_DECISAO, valor);
  }

  alterarStatus(): void {
    if (this.salvando() || this.statusForm.invalid) return;
    const { status, motivo } = this.statusForm.getRawValue();
    this.executar(this.api.alterarStatusAtendimento(this.id(), status, motivo), 'Status atualizado.');
  }

  iniciarManual(): void {
    if (this.salvando()) return;
    if (this.manualForm.invalid) {
      this.manualForm.markAllAsTouched();
      this.erro.set('Informe o motivo e confirme o início manual.');
      return;
    }
    this.executar(
      this.api.iniciarAtendimentoManualmente(this.id(), this.manualForm.getRawValue().motivo),
      'Atendimento iniciado manualmente.',
    );
  }

  private carregar(): void {
    this.carregando.set(true);
    this.api.atendimento(this.id())
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: a => this.definir(a),
        error: e => this.erro.set(mensagemErro(e, 'Não foi possível carregar o atendimento.')),
      });
  }

  private executar(chamada: ReturnType<ApiService['atendimento']>, mensagem: string): void {
    this.erro.set('');
    this.sucesso.set('');
    this.salvando.set(true);
    chamada.pipe(finalize(() => this.salvando.set(false))).subscribe({
      next: a => {
        this.definir(a);
        this.manualForm.reset();
        this.sucesso.set(mensagem);
      },
      error: e => this.erro.set(mensagemErro(e)),
    });
  }

  private definir(a: Atendimento): void {
    this.atendimento.set(a);
    this.statusForm.patchValue({ status: a.status, motivo: '' });
  }
}
