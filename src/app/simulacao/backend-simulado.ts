import {
  HttpBackend,
  HttpErrorResponse,
  HttpEvent,
  HttpRequest,
  HttpResponse,
  HttpXhrBackend,
} from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, delay, Observable, of, switchMap, throwError, timer } from 'rxjs';

import { RAIZ_API } from '../dados/api.service';
import { ErroNegocio } from '../dominio/regras';
import { ApiSimulada, Armazenamento } from './api-simulada';

const CHAVE = 'controle-equipamentos:banco';
const ATRASO_MS = 150;

const navegador: Armazenamento = {
  ler: () => {
    try {
      return localStorage.getItem(CHAVE);
    } catch {
      return null;
    }
  },
  gravar: (conteudo) => {
    try {
      localStorage.setItem(CHAVE, conteudo);
    } catch {}
  },
};

@Injectable()
export class BackendSimulado implements HttpBackend {
  private readonly rede = inject(HttpXhrBackend);
  private api = new ApiSimulada(navegador);

  restaurar(): void {
    try {
      localStorage.removeItem(CHAVE);
    } catch {}
    this.api = new ApiSimulada(navegador);
  }

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    if (!req.url.startsWith(`${RAIZ_API}/`)) {
      return this.rede.handle(req);
    }
    return defer(() => {
      const caminho = req.url.slice(RAIZ_API.length);
      const { status, body } = this.api.atender(
        req.method,
        caminho,
        new URLSearchParams(req.params.toString()),
        req.body,
      );
      return of(new HttpResponse({ status, body: structuredClone(body), url: req.url })).pipe(
        delay(ATRASO_MS),
      );
    }).pipe(
      catchError((erro: unknown) => {
        if (!(erro instanceof ErroNegocio)) {
          throw erro;
        }
        const { status, code, message, detailedMessage } = erro;
        const resposta = new HttpErrorResponse({
          status,
          url: req.url,
          error: { code, message, detailedMessage },
        });
        return timer(ATRASO_MS).pipe(switchMap(() => throwError(() => resposta)));
      }),
    );
  }
}
