import { Component, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  PoComboOption,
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
import { Consulta, DadosEmprestimo, Emprestimo, SITUACOES_EMPRESTIMO } from '../../dominio/modelos';
import { paraIso, PRAZO_MAXIMO_DIAS, somarDias } from '../../dominio/regras';

const NOVO: DadosEmprestimo = {
  equipamento: '',
  colaborador: '',
  setor: '',
  dataPrevista: '',
  observacao: '',
};

@Component({
  selector: 'app-emprestimos',
  imports: [PoModule, FormsModule],
  templateUrl: './emprestimos.html',
})
export class Emprestimos implements OnInit {
  private readonly api = inject(ApiService);
  private readonly rota = inject(ActivatedRoute);
  private readonly notificacao = inject(PoNotificationService);
  private readonly modalNovo = viewChild.required<PoModalComponent>('modalNovo');
  private readonly modalDevolucao = viewChild.required<PoModalComponent>('modalDevolucao');
  private readonly formulario = viewChild.required<NgForm>('formulario');

  protected readonly itens = signal<Emprestimo[]>([]);
  protected readonly temMais = signal(false);
  protected readonly carregando = signal(false);
  protected readonly disponiveis = signal<PoComboOption[]>([]);
  protected readonly devolvendo = signal<Emprestimo | null>(null);
  protected dados: DadosEmprestimo = { ...NOVO };
  protected manutencao = false;
  protected consulta: Consulta = { page: 1, pageSize: 10, situacao: '' };
  protected hoje = paraIso(new Date());
  protected limite = somarDias(this.hoje, PRAZO_MAXIMO_DIAS);
  private busca?: Subscription;

  protected readonly filtroSituacoes = [
    { value: 'TODAS', label: 'Todas' },
    ...SITUACOES_EMPRESTIMO,
  ];
  protected readonly acoesPagina: PoPageAction[] = [
    { label: 'Novo empréstimo', icon: 'an an-plus', action: () => this.abrirNovo() },
  ];
  protected readonly filtro: PoPageFilter = {
    placeholder: 'Buscar por colaborador, setor ou equipamento',
    width: 5,
    action: (termo: string) => this.pesquisar({ search: termo }),
  };
  protected readonly acoesTabela: PoTableAction[] = [
    {
      label: 'Devolver',
      icon: 'an an-arrow-u-up-left',
      action: (e: Emprestimo) => this.abrirDevolucao(e),
      disabled: (e: Emprestimo) => e.situacao === 'DEVOLVIDO',
    },
  ];
  protected readonly colunas: PoTableColumn[] = [
    { property: 'numero', label: 'Número' },
    {
      property: 'situacao',
      label: 'Situação',
      type: 'label',
      labels: [
        { value: 'ABERTO', label: 'No prazo', color: '#d6e6f7', textColor: '#0b3d70' },
        { value: 'ATRASADO', label: 'Atrasado', color: '#fbdcd6', textColor: '#7a1f10' },
        { value: 'DEVOLVIDO', label: 'Devolvido', color: '#d6f0dd', textColor: '#0f5223' },
      ],
    },
    { property: 'descricaoEquipamento', label: 'Equipamento' },
    { property: 'colaborador', label: 'Colaborador' },
    { property: 'setor', label: 'Setor' },
    { property: 'dataEmprestimo', label: 'Retirada', type: 'date' },
    { property: 'dataPrevista', label: 'Prevista', type: 'date' },
    { property: 'dataDevolucao', label: 'Devolvido em', type: 'date' },
  ];

  protected readonly cancelarNovo: PoModalAction = {
    label: 'Cancelar',
    action: () => this.modalNovo().close(),
  };
  protected readonly confirmarNovo: PoModalAction = {
    label: 'Emprestar',
    action: () => this.emprestar(),
  };
  protected readonly cancelarDevolucao: PoModalAction = {
    label: 'Cancelar',
    action: () => this.modalDevolucao().close(),
  };
  protected readonly confirmarDevolucao: PoModalAction = {
    label: 'Confirmar devolução',
    action: () => this.devolver(),
  };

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
      .emprestimos(this.consulta)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: ({ items, hasNext }) => {
          this.itens.update((atuais) => (this.consulta.page === 1 ? items : [...atuais, ...items]));
          this.temMais.set(hasNext);
        },
        error: ignorarErroExibido,
      });
  }

  private abrirNovo(): void {
    this.hoje = paraIso(new Date());
    this.limite = somarDias(this.hoje, PRAZO_MAXIMO_DIAS);
    this.dados = { ...NOVO };
    this.api.equipamentos({ situacao: '1', pageSize: 100 }).subscribe({
      next: ({ items }) => {
        this.disponiveis.set(
          items.map((e) => ({ value: e.codigo, label: `${e.patrimonio} - ${e.descricao}` })),
        );
        this.formulario().control.markAsUntouched();
        this.modalNovo().open();
      },
      error: ignorarErroExibido,
    });
  }

  private emprestar(): void {
    if (this.confirmarNovo.loading) {
      return;
    }
    if (this.formulario().invalid) {
      this.formulario().control.markAllAsTouched();
      this.notificacao.warning('Preencha os campos obrigatórios com valores válidos.');
      return;
    }
    this.confirmarNovo.loading = true;
    this.api
      .emprestar(this.dados)
      .pipe(finalize(() => (this.confirmarNovo.loading = false)))
      .subscribe({
        next: ({ numero }) => {
          this.notificacao.success(`Empréstimo ${numero} registrado.`);
          this.modalNovo().close();
          this.pesquisar();
        },
        error: ignorarErroExibido,
      });
  }

  private abrirDevolucao(emprestimo: Emprestimo): void {
    this.manutencao = false;
    this.devolvendo.set(emprestimo);
    this.modalDevolucao().open();
  }

  private devolver(): void {
    const emprestimo = this.devolvendo();
    if (!emprestimo || this.confirmarDevolucao.loading) {
      return;
    }
    this.confirmarDevolucao.loading = true;
    this.api
      .devolver(emprestimo.numero, this.manutencao)
      .pipe(finalize(() => (this.confirmarDevolucao.loading = false)))
      .subscribe({
        next: () => {
          this.notificacao.success('Devolução registrada.');
          this.modalDevolucao().close();
          this.pesquisar();
        },
        error: ignorarErroExibido,
      });
  }
}
