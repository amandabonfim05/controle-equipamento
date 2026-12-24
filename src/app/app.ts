import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PoDialogService, PoMenuItem, PoModule } from '@po-ui/ng-components';

import { DEMONSTRACAO, obterRestaurador } from './plataforma/plataforma';

@Component({
  selector: 'app-root',
  imports: [PoModule, RouterOutlet],
  template: `
    <div class="po-wrapper">
      <po-toolbar p-title="Controle de Equipamentos" [p-show-notification]="false" />
      <po-menu [p-menus]="menus" />
      <router-outlet />
    </div>
  `,
})
export class App {
  private readonly dialogo = inject(PoDialogService);
  private readonly restaurar = obterRestaurador();

  protected readonly menus: PoMenuItem[] = [
    { label: 'Painel', shortLabel: 'Painel', icon: 'an an-chart-bar', link: '/painel' },
    {
      label: 'Empréstimos',
      shortLabel: 'Emprést.',
      icon: 'an an-arrows-left-right',
      link: '/emprestimos',
    },
    { label: 'Equipamentos', shortLabel: 'Equip.', icon: 'an an-laptop', link: '/equipamentos' },
    ...(DEMONSTRACAO
      ? [
          {
            label: 'Restaurar dados de exemplo',
            shortLabel: 'Restaurar',
            icon: 'an an-arrow-counter-clockwise',
            action: () => this.confirmarRestauracao(),
          },
        ]
      : []),
  ];

  private confirmarRestauracao(): void {
    this.dialogo.confirm({
      title: 'Restaurar dados de exemplo',
      message: 'Tudo o que você cadastrou nesta demonstração será apagado. Deseja continuar?',
      confirm: () => {
        this.restaurar?.();
        window.location.reload();
      },
    });
  }
}
