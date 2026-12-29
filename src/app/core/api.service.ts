import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import {
  Atendimento,
  AtualizarContato,
  Contato,
  CorrigirFormulario,
  FiltrosAtendimentos,
  Formulario,
  FormularioPublico,
  ImportacaoFormulario,
  NovoUsuario,
  Origem,
  Pagina,
  ProblemaApi,
  StatusAtendimento,
  StatusTriagem,
  TentativaPrimeiroDisparo,
  TipoOrigem,
  Usuario,
} from './api.models';

const BASE = '/api/v1';

function parametros(valores: object): HttpParams {
  let params = new HttpParams();
  for (const [chave, valor] of Object.entries(valores)) {
    if (valor === undefined || valor === null) continue;
    const texto = String(valor).trim();
    if (texto) params = params.set(chave, texto);
  }
  return params;
}

/** Extrai uma mensagem amigável de um erro HTTP no formato ProblemDetail da API. */
export function mensagemErro(erro: unknown, padrao = 'Não foi possível concluir a operação.'): string {
  if (!(erro instanceof HttpErrorResponse)) return padrao;
  if (erro.status === 0) return 'Sem conexão com o servidor. Verifique a rede e tente novamente.';
  if (erro.status === 403) return 'Você não tem permissão para esta operação.';
  const problema = erro.error as ProblemaApi | null;
  if (problema?.erros) {
    const mensagens = Object.values(problema.erros).filter(Boolean);
    if (mensagens.length) return mensagens.join(' ');
  }
  return problema?.detail || padrao;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // ---------- Formulário público e origens ----------

  enviarFormulario(dados: FormularioPublico): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${BASE}/formularios`, dados);
  }

  origens(tipo?: TipoOrigem | ''): Observable<Origem[]> {
    return this.http.get<Origem[]>(`${BASE}/formularios/origens`, { params: parametros({ tipo }) });
  }

  origensAdministracao(): Observable<Origem[]> {
    return this.http.get<Origem[]>(`${BASE}/formularios/origens/administracao`);
  }

  cadastrarOrigem(nome: string, tipo: TipoOrigem): Observable<Origem> {
    return this.http.post<Origem>(`${BASE}/formularios/origens`, { nome, tipo });
  }

  renomearOrigem(id: string, nome: string): Observable<Origem> {
    return this.http.patch<Origem>(`${BASE}/formularios/origens/${encodeURIComponent(id)}/nome`, { nome });
  }

  alterarOrigemAtiva(id: string, ativa: boolean): Observable<Origem> {
    return this.http.patch<Origem>(`${BASE}/formularios/origens/${encodeURIComponent(id)}/ativa`, { ativa });
  }

  // ---------- Formulários (gestão) ----------

  formularios(status: StatusTriagem | '', pagina: number, tamanho: number): Observable<Pagina<Formulario>> {
    return this.http.get<Pagina<Formulario>>(`${BASE}/formularios`, {
      params: parametros({ status, page: pagina, size: tamanho }),
    });
  }

  formulario(id: string): Observable<Formulario> {
    return this.http.get<Formulario>(`${BASE}/formularios/${encodeURIComponent(id)}`);
  }

  corrigirFormulario(id: string, dados: CorrigirFormulario): Observable<Formulario> {
    return this.http.patch<Formulario>(`${BASE}/formularios/${encodeURIComponent(id)}/corrigir`, dados);
  }

  reprocessarFormulario(id: string): Observable<Formulario> {
    return this.http.post<Formulario>(`${BASE}/formularios/${encodeURIComponent(id)}/reprocessar`, {});
  }

  importarFormularios(arquivo: File): Observable<ImportacaoFormulario> {
    const corpo = new FormData();
    corpo.append('arquivo', arquivo);
    return this.http.post<ImportacaoFormulario>(`${BASE}/formularios/importacoes`, corpo);
  }

  // ---------- Atendimentos ----------

  atendimentos(filtros: FiltrosAtendimentos, pagina: number, tamanho: number): Observable<Pagina<Atendimento>> {
    return this.http.get<Pagina<Atendimento>>(`${BASE}/atendimentos`, {
      params: parametros({ ...filtros, page: pagina, size: tamanho }),
    });
  }

  /** Busca todas as páginas de uma listagem (a API limita o tamanho da página a 100). */
  private todasAsPaginas<T>(buscar: (pagina: number) => Observable<Pagina<T>>): Observable<T[]> {
    return buscar(0).pipe(
      switchMap(primeira => {
        const total = primeira.page.totalPages;
        if (total <= 1) return of(primeira.content);
        const restantes = Array.from({ length: total - 1 }, (_, i) => buscar(i + 1));
        return forkJoin(restantes).pipe(map(paginas => [primeira.content, ...paginas.map(p => p.content)].flat()));
      }),
    );
  }

  todosAtendimentos(filtros: FiltrosAtendimentos): Observable<Atendimento[]> {
    return this.todasAsPaginas(pagina => this.atendimentos(filtros, pagina, 100));
  }

  todosFormularios(): Observable<Formulario[]> {
    return this.todasAsPaginas(pagina => this.formularios('', pagina, 100));
  }

  atendimento(id: string): Observable<Atendimento> {
    return this.http.get<Atendimento>(`${BASE}/atendimentos/${encodeURIComponent(id)}`);
  }

  alterarStatusAtendimento(id: string, status: StatusAtendimento, motivo: string): Observable<Atendimento> {
    return this.http.patch<Atendimento>(`${BASE}/atendimentos/${encodeURIComponent(id)}/status`, {
      status,
      motivo: motivo.trim() || null,
    });
  }

  iniciarAtendimentoManualmente(id: string, motivo: string): Observable<Atendimento> {
    return this.http.post<Atendimento>(`${BASE}/atendimentos/${encodeURIComponent(id)}/iniciar-manualmente`, {
      confirmado: true,
      motivo: motivo.trim(),
    });
  }

  // ---------- Contatos ----------

  contatos(nome: string, telefone: string, pagina: number, tamanho: number): Observable<Pagina<Contato>> {
    return this.http.get<Pagina<Contato>>(`${BASE}/contatos`, {
      params: parametros({ nome, telefone, page: pagina, size: tamanho }),
    });
  }

  contato(id: string): Observable<Contato> {
    return this.http.get<Contato>(`${BASE}/contatos/${encodeURIComponent(id)}`);
  }

  atendimentosDoContato(id: string): Observable<Atendimento[]> {
    return this.http.get<Atendimento[]>(`${BASE}/contatos/${encodeURIComponent(id)}/atendimentos`);
  }

  tentativasPrimeiroDisparo(id: string): Observable<TentativaPrimeiroDisparo[]> {
    return this.http.get<TentativaPrimeiroDisparo[]>(
      `${BASE}/contatos/${encodeURIComponent(id)}/primeiro-disparo/tentativas`,
    );
  }

  atualizarContato(id: string, dados: AtualizarContato): Observable<Contato> {
    return this.http.put<Contato>(`${BASE}/contatos/${encodeURIComponent(id)}`, dados);
  }

  // ---------- Usuários ----------

  usuarios(pagina: number, tamanho: number): Observable<Pagina<Usuario>> {
    return this.http.get<Pagina<Usuario>>(`${BASE}/usuarios`, { params: parametros({ page: pagina, size: tamanho }) });
  }

  cadastrarUsuario(dados: NovoUsuario): Observable<Usuario> {
    return this.http.post<Usuario>(`${BASE}/usuarios`, dados);
  }

  alterarUsuarioAtivo(id: string, ativo: boolean): Observable<Usuario> {
    return this.http.patch<Usuario>(`${BASE}/usuarios/${encodeURIComponent(id)}/ativo`, { ativo });
  }
}
