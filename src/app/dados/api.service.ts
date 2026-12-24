import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  Consulta,
  DadosEmprestimo,
  DadosEquipamento,
  Emprestimo,
  Equipamento,
  Pagina,
  Resumo,
} from '../dominio/modelos';

export const RAIZ_API = '/controle-equipamentos/v1';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  resumo(): Observable<Resumo> {
    return this.http.get<Resumo>(`${RAIZ_API}/resumo`);
  }

  equipamentos(consulta: Consulta): Observable<Pagina<Equipamento>> {
    return this.http.get<Pagina<Equipamento>>(`${RAIZ_API}/equipamentos`, {
      params: this.parametros(consulta),
    });
  }

  salvarEquipamento(dados: DadosEquipamento, codigo?: string): Observable<Equipamento> {
    return codigo
      ? this.http.put<Equipamento>(`${RAIZ_API}/equipamentos/${codigo}`, dados)
      : this.http.post<Equipamento>(`${RAIZ_API}/equipamentos`, dados);
  }

  excluirEquipamento(codigo: string): Observable<void> {
    return this.http.delete<void>(`${RAIZ_API}/equipamentos/${codigo}`);
  }

  emprestimos(consulta: Consulta): Observable<Pagina<Emprestimo>> {
    return this.http.get<Pagina<Emprestimo>>(`${RAIZ_API}/emprestimos`, {
      params: this.parametros(consulta),
    });
  }

  emprestar(dados: DadosEmprestimo): Observable<Emprestimo> {
    return this.http.post<Emprestimo>(`${RAIZ_API}/emprestimos`, dados);
  }

  devolver(numero: string, manutencao: boolean): Observable<Emprestimo> {
    return this.http.post<Emprestimo>(`${RAIZ_API}/emprestimos/${numero}/devolucao`, {
      manutencao,
    });
  }

  private parametros(consulta: Consulta): HttpParams {
    let params = new HttpParams();
    for (const [chave, valor] of Object.entries(consulta)) {
      if (valor !== undefined && valor !== '') {
        params = params.set(chave, valor);
      }
    }
    return params;
  }
}

export function ignorarErroExibido(erro: unknown): void {
  if (!(erro instanceof HttpErrorResponse)) {
    throw erro;
  }
}
