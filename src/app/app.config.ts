import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import {
  ApplicationConfig,
  importProvidersFrom,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withHashLocation } from '@angular/router';
import { PoHttpInterceptorModule, PoI18nModule, PoModule } from '@po-ui/ng-components';

import { routes } from './app.routes';
import { fornecerPlataforma } from './plataforma/plataforma';

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideAnimations(),
    provideRouter(routes, withHashLocation()),
    provideHttpClient(withInterceptorsFromDi()),
    importProvidersFrom(
      PoModule,
      PoHttpInterceptorModule,
      PoI18nModule.config({
        default: { language: 'pt', context: 'geral' },
        contexts: { geral: {} },
      }),
    ),
    { provide: LOCALE_ID, useValue: 'pt' },
    fornecerPlataforma(),
  ],
};
