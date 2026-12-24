import { Component, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  PoDialogService,
  PoModalAction,
  PoModalComponent,
  PoModule,
  PoNotificationService,
  PoPageAction,
  PoPageFilter,
  PoTableAction,
  PoTableColumn,
} from '@po-ui/ng-components';
import { finalize, Subscription } from 'rxjs';

import { ApiService, ignorarErroExibido } from '../../dados/api.service';
import {
  CATEGORIAS,
  Consulta,
  DadosEquipamento,
  Equipamento,
  SITUACOES_EQUIPAMENTO,
} from '../../dominio/modelos';

const NOVO: DadosEquipamento = {
  descricao: '',
  marca: '',
  categoria: 'NOTEBOOK',
  patrimonio: '',
  situacao: '1',
};

@Component({
  selector: 'app-equipamentos',
  imports: [PoModule, FormsModule],
  templateUrl: './equipamentos.html',
})
export class Equipamentos implements OnInit {
  private readonly api = inject(ApiService);
  private readonly rota = inject(ActivatedRoute);
  private readonly dialogo = inject(PoDialogService);
  private readonly notificacao = inject(PoNotificationService);
  private readonly modal = viewChild.required<PoModalComponent>('modal');
  private readonly formulario = viewChild.required<NgForm>('formulario');

  protected readonly itens = signal<Equipamento[]>([]);
  protected readonly temMais = signal(false);
  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly editando = signal<Equipamento | null>(null);
  protected dados: DadosEquipamento = { ...NOVO };
  protected consulta: Consulta = { page: 1, pageSize: 10, situacao: '', categoria: '' };
  private busca?: Subscription;

  protected readonly categorias = CATEGORIAS;
  protected readonly filtroCategorias = [{ value: 'TODAS', label: 'Todas' }, ...CATEGORIAS];
  protected readonly filtroSituacoes = [
    { value: 'TODAS', label: 'Todas' },
    ...SITUACOES_EQUIPAMENTO,
  ];
  protected readonly situacoes = SITUACOES_EQUIPAMENTO.filter((s) => s.value !== '2');

  protected readonly acoesPagina: PoPageAction[] = [
    { label: 'Novo equipamento', icon: 'an an-plus', action: () => this.abrir() },
  ];
  protected readonly filtro: PoPageFilter = {
    placeholder: 'Buscar por descrição, marca ou patrimônio',
    width: 5,
    action: (termo: string) => this.pesquisar({ search: termo }),
  };
  protected readonly acoesTabela: PoTableAction[] = [
    { label: 'Editar', icon: 'an an-pencil-simple', action: (e: Equipamento) => this.abrir(e) },
    {
      label: 'Excluir',
      icon: 'an an-trash',
      type: 'danger',
      action: (e: Equipamento) => this.excluir(e),
    },
  ];
  protected readonly colunas: PoTableColumn[] = [
    { property: 'patrimonio', label: 'Patrimônio' },
    { property: 'descricao', label: 'Descrição' },
    { property: 'marca', label: 'Marca' },
    {
      property: 'categoria',
      label: 'Categoria',
      type: 'label',
      labels: CATEGORIAS.map((c) => ({ ...c, color: '#eee6f4', textColor: '#4a1f63' })),
    },
    {
      property: 'situacao',
      label: 'Situação',
      type: 'label',
      labels: [
        { value: '1', label: 'Disponível', color: '#d6f0dd', textColor: '#0f5223' },
        { value: '2', label: 'Emprestado', color: '#d6e6f7', textColor: '#0b3d70' },
        { value: '3', label: 'Em manutenção', color: '#fdeccb', textColor: '#694400' },
        { value: '4', label: 'Baixado', color: '#e5e9ea', textColor: '#2c3739' },
      ],
    },
  ];

  protected readonly fechar: PoModalAction = {
    label: 'Cancelar',
    action: () => this.modal().close(),
  };
  protected readonly confirmar: PoModalAction = { label: 'Salvar', action: () => this.salvar() };

  ngOnInit(): void {
    this.consulta.situacao = this.rota.snapshot.queryParamMap.get('situacao') ?? '';
    this.pesquisar();
  }

  protected pesquisar(mudanca: Consulta = {}): void {
    this.consulta = { ...this.consulta, ...mudanca, page: 1 };
    this.buscar();
  }

  protected carregarMais(): void {
    this.consulta = { ...this.consulta, page: (this.consulta.page ?? 1) + 1 };
    this.buscar();
  }

  private buscar(): void {
    this.busca?.unsubscribe();
    this.carregando.set(true);
    this.busca = this.api
      .equipamentos(this.consulta)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: ({ items, hasNext }) => {
          this.itens.update((atuais) => (this.consulta.page === 1 ? items : [...atuais, ...items]));
          this.temMais.set(hasNext);
        },
        error: ignorarErroExibido,
      });
  }

  private abrir(equipamento?: Equipamento): void {
    this.editando.set(equipamento ?? null);
    const { descricao, marca, categoria, patrimonio, situacao } = equipamento ?? NOVO;
    this.dados = { descricao, marca, categoria, patrimonio, situacao };
    this.modal().open();
  }

  private salvar(): void {
    if (this.salvando()) {
      return;
    }
    if (this.formulario().invalid) {
      this.formulario().control.markAllAsTouched();
      this.notificacao.warning('Preencha os campos obrigatórios.');
      return;
    }
    this.ocupar(true);
    this.api
      .salvarEquipamento(this.dados, this.editando()?.codigo)
      .pipe(finalize(() => this.ocupar(false)))
      .subscribe({
        next: () => {
          this.notificacao.success('Equipamento salvo.');
          this.modal().close();
          this.pesquisar();
        },
        error: ignorarErroExibido,
      });
  }

  private excluir(equipamento: Equipamento): void {
    this.dialogo.confirm({
      title: 'Excluir equipamento',
      message: `Excluir ${equipamento.descricao} (${equipamento.patrimonio})?`,
      confirm: () =>
        this.api.excluirEquipamento(equipamento.codigo).subscribe({
          next: () => {
            this.notificacao.success('Equipamento excluído.');
            this.pesquisar();
          },
          error: ignorarErroExibido,
        }),
    });
  }

  private ocupar(valor: boolean): void {
    this.salvando.set(valor);
    this.confirmar.loading = valor;
  }
}
