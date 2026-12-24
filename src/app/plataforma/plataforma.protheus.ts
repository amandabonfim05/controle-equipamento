import {
  EnvironmentProviders,
  importProvidersFrom,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { ProAppConfigService, ProtheusLibCoreModule } from '@totvs/protheus-lib-core';

export const DEMONSTRACAO = false;

export function fornecerPlataforma(): EnvironmentProviders {
  return makeEnvironmentProviders([
    importProvidersFrom(ProtheusLibCoreModule),
    provideAppInitializer(async () => {
      await inject(ProAppConfigService).loadAppConfig();
    }),
  ]);
}

export function obterRestaurador(): (() => void) | null {
  return null;
}
