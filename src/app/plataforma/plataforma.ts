import { HttpBackend } from '@angular/common/http';
import { EnvironmentProviders, inject, makeEnvironmentProviders } from '@angular/core';

import { BackendSimulado } from '../simulacao/backend-simulado';

export const DEMONSTRACAO = true;

export function fornecerPlataforma(): EnvironmentProviders {
  return makeEnvironmentProviders([
    BackendSimulado,
    { provide: HttpBackend, useExisting: BackendSimulado },
  ]);
}

export function obterRestaurador(): (() => void) | null {
  const backend = inject(BackendSimulado);
  return () => backend.restaurar();
}
