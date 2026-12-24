import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  PoChartOptions,
  PoChartSerie,
  PoChartType,
  PoModule,
  PoTableColumn,
} from '@po-ui/ng-components';
import { finalize, forkJoin } from 'rxjs';

import { ApiService, ignorarErroExibido } from '../../dados/api.service';
import { CATEGORIAS, Emprestimo, Resumo } from '../../dominio/modelos';
import { DEMONSTRACAO } from '../../plataforma/plataforma';

@Component({
  selector: 'app-painel',
  imports: [PoModule],
  templateUrl: './painel.html',
  styleUrl: './painel.css',
})
export class Painel {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly demonstracao = DEMONSTRACAO;
  protected readonly carregando = signal(true);
  protected readonly resumo = signal<Resumo | null>(null);
  protected readonly atrasados = signal<Emprestimo[]>([]);

  protected readonly indicadores = computed(() => {
    const r = this.resumo();
    return [
      {
        id: 'disponiveis',
        rotulo: 'Disponíveis',
        valor: r?.disponiveis,
        rota: 'equipamentos',
        situacao: '1',
      },
      {
        id: 'emprestados',
        rotulo: 'Emprestados',
        valor: r?.emprestados,
        rota: 'equipamentos',
        situacao: '2',
      },
      {
        id: 'manutencao',
        rotulo: 'Em manutenção',
        valor: r?.manutencao,
        rota: 'equipamentos',
        situacao: '3',
      },
      {
        id: 'atrasados',
        rotulo: 'Atrasados',
        valor: r?.atrasados,
        rota: 'emprestimos',
        situacao: 'ATRASADO',
      },
    ];
  });

  protected readonly tipoGrafico = PoChartType.Column;
  protected readonly opcoesGrafico: PoChartOptions = {
    axis: { minRange: 0, gridLines: 5 },
    legend: true,
  };
  protected readonly categorias = CATEGORIAS.map((c) => c.label);
  protected readonly series = computed<PoChartSerie[]>(() => {
    const itens = this.resumo()?.porCategoria ?? [];
    return [
      { label: 'Total', data: itens.map((i) => i.total), color: '#c9b3da' },
      { label: 'Emprestados', data: itens.map((i) => i.emprestados), color: '#753399' },
    ];
  });

  protected readonly colunas: PoTableColumn[] = [
    { property: 'descricaoEquipamento', label: 'Equipamento' },
    { property: 'colaborador', label: 'Colaborador' },
    { property: 'dataPrevista', label: 'Prevista', type: 'date' },
  ];

  constructor() {
    forkJoin({
      resumo: this.api.resumo(),
      atrasados: this.api.emprestimos({ situacao: 'ATRASADO', pageSize: 5 }),
    })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: ({ resumo, atrasados }) => {
          this.resumo.set(resumo);
          this.atrasados.set(atrasados.items);
        },
        error: ignorarErroExibido,
      });
  }

  protected abrir(rota: string, situacao: string): void {
    this.router.navigate(['/', rota], { queryParams: { situacao } });
  }
}
