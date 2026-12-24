import {
  CATEGORIAS,
  DadosEmprestimo,
  DadosEquipamento,
  Emprestimo,
  Equipamento,
  Pagina,
  Resumo,
} from '../dominio/modelos';
import {
  calcularSituacao,
  ErroNegocio,
  paraIso,
  validarEmprestimo,
  validarEquipamento,
} from '../dominio/regras';
import { dadosIniciais } from './dados-iniciais';

export type EmprestimoGravado = Omit<Emprestimo, 'situacao' | 'descricaoEquipamento'>;

export interface Armazenamento {
  ler(): string | null;
  gravar(conteudo: string): void;
}

interface Banco {
  equipamentos: Equipamento[];
  emprestimos: EmprestimoGravado[];
}

export class ApiSimulada {
  private banco: Banco;

  constructor(
    private readonly armazenamento: Armazenamento,
    private readonly relogio: () => Date = () => new Date(),
  ) {
    this.banco = this.carregar();
  }

  atender(
    metodo: string,
    caminho: string,
    query: URLSearchParams,
    corpo: unknown,
  ): { status: number; body: unknown } {
    const [recurso, id, acao, ...resto] = caminho.split('/').filter(Boolean);
    const dados = (corpo ?? {}) as Record<string, unknown>;
    const rota = [metodo, recurso, id && ':id', acao, ...resto].filter(Boolean).join(' ');

    switch (rota) {
      case 'GET resumo':
        return { status: 200, body: this.resumo() };
      case 'GET equipamentos':
        return { status: 200, body: this.listarEquipamentos(query) };
      case 'POST equipamentos':
        return { status: 201, body: this.incluirEquipamento(dados) };
      case 'PUT equipamentos :id':
        return { status: 200, body: this.alterarEquipamento(id, dados) };
      case 'DELETE equipamentos :id':
        this.excluirEquipamento(id);
        return { status: 204, body: null };
      case 'GET emprestimos':
        return { status: 200, body: this.listarEmprestimos(query) };
      case 'POST emprestimos':
        return { status: 201, body: this.emprestar(dados) };
      case 'POST emprestimos :id devolucao':
        return { status: 200, body: this.devolver(id, dados['manutencao'] === true) };
      default:
        throw new ErroNegocio(404, 'CEQ404', 'Rota não encontrada.', `${metodo} ${caminho}`);
    }
  }

  private get hoje(): string {
    return paraIso(this.relogio());
  }

  private resumo(): Resumo {
    const contar = (situacao: string) =>
      this.banco.equipamentos.filter((e) => e.situacao === situacao).length;
    return {
      disponiveis: contar('1'),
      emprestados: contar('2'),
      manutencao: contar('3'),
      atrasados: this.banco.emprestimos.filter((e) => calcularSituacao(e, this.hoje) === 'ATRASADO')
        .length,
      porCategoria: CATEGORIAS.map(({ value }) => {
        const itens = this.banco.equipamentos.filter(
          (e) => e.categoria === value && e.situacao !== '4',
        );
        return {
          categoria: value,
          total: itens.length,
          emprestados: itens.filter((e) => e.situacao === '2').length,
        };
      }),
    };
  }

  private listarEquipamentos(query: URLSearchParams): Pagina<Equipamento> {
    const itens = this.banco.equipamentos
      .filter((e) => !query.get('situacao') || e.situacao === query.get('situacao'))
      .filter((e) => !query.get('categoria') || e.categoria === query.get('categoria'))
      .filter((e) => contem(query.get('search'), e.codigo, e.descricao, e.marca, e.patrimonio))
      .sort((a, b) => a.codigo.localeCompare(b.codigo));
    return paginar(itens, query);
  }

  private incluirEquipamento(corpo: Record<string, unknown>): Equipamento {
    const dados = lerEquipamento(corpo);
    validarEquipamento(dados, this.banco.equipamentos);
    const novo = { codigo: proximo(this.banco.equipamentos.map((e) => e.codigo)), ...dados };
    this.banco.equipamentos.push(novo);
    this.salvar();
    return novo;
  }

  private alterarEquipamento(codigo: string, corpo: Record<string, unknown>): Equipamento {
    const atual = this.buscarEquipamento(codigo);
    const dados = lerEquipamento(corpo);
    validarEquipamento(dados, this.banco.equipamentos, atual);
    Object.assign(atual, dados);
    this.salvar();
    return atual;
  }

  private excluirEquipamento(codigo: string): void {
    this.buscarEquipamento(codigo);
    if (this.banco.emprestimos.some((e) => e.equipamento === codigo)) {
      throw new ErroNegocio(
        409,
        'CEQ012',
        'Equipamento com histórico de empréstimo não pode ser excluído.',
        'Altere a situação para Baixado para tirá-lo de uso sem perder o histórico.',
      );
    }
    this.banco.equipamentos = this.banco.equipamentos.filter((e) => e.codigo !== codigo);
    this.salvar();
  }

  private listarEmprestimos(query: URLSearchParams): Pagina<Emprestimo> {
    const itens = this.banco.emprestimos
      .map((e) => this.completar(e))
      .filter((e) => !query.get('situacao') || e.situacao === query.get('situacao'))
      .filter((e) =>
        contem(query.get('search'), e.numero, e.colaborador, e.setor, e.descricaoEquipamento),
      )
      .sort((a, b) => b.numero.localeCompare(a.numero));
    return paginar(itens, query);
  }

  private emprestar(corpo: Record<string, unknown>): Emprestimo {
    const dados: DadosEmprestimo = {
      equipamento: texto(corpo['equipamento']),
      colaborador: texto(corpo['colaborador']),
      setor: texto(corpo['setor']),
      dataPrevista: texto(corpo['dataPrevista']),
      observacao: texto(corpo['observacao']),
    };
    const equipamento = this.banco.equipamentos.find((e) => e.codigo === dados.equipamento);
    validarEmprestimo(dados, equipamento, this.hoje);
    const novo: EmprestimoGravado = {
      numero: proximo(this.banco.emprestimos.map((e) => e.numero)),
      ...dados,
      dataEmprestimo: this.hoje,
      dataDevolucao: '',
    };
    this.banco.emprestimos.push(novo);
    equipamento!.situacao = '2';
    this.salvar();
    return this.completar(novo);
  }

  private devolver(numero: string, manutencao: boolean): Emprestimo {
    const emprestimo = this.banco.emprestimos.find((e) => e.numero === numero);
    if (!emprestimo) {
      throw new ErroNegocio(404, 'CEQ013', 'Empréstimo não encontrado.');
    }
    if (emprestimo.dataDevolucao) {
      throw new ErroNegocio(409, 'CEQ014', 'Este empréstimo já foi devolvido.');
    }
    emprestimo.dataDevolucao = this.hoje;
    this.buscarEquipamento(emprestimo.equipamento).situacao = manutencao ? '3' : '1';
    this.salvar();
    return this.completar(emprestimo);
  }

  private buscarEquipamento(codigo: string): Equipamento {
    const equipamento = this.banco.equipamentos.find((e) => e.codigo === codigo);
    if (!equipamento) {
      throw new ErroNegocio(404, 'CEQ010', 'Equipamento não encontrado.');
    }
    return equipamento;
  }

  private completar(e: EmprestimoGravado): Emprestimo {
    return {
      ...e,
      descricaoEquipamento: this.buscarEquipamento(e.equipamento).descricao,
      situacao: calcularSituacao(e, this.hoje),
    };
  }

  private carregar(): Banco {
    try {
      const banco = JSON.parse(this.armazenamento.ler() ?? 'null') as Banco | null;
      if (Array.isArray(banco?.equipamentos) && Array.isArray(banco?.emprestimos)) {
        return banco;
      }
    } catch {}
    return dadosIniciais(this.hoje);
  }

  private salvar(): void {
    this.armazenamento.gravar(JSON.stringify(this.banco));
  }
}

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

function lerEquipamento(corpo: Record<string, unknown>): DadosEquipamento {
  return {
    descricao: texto(corpo['descricao']),
    marca: texto(corpo['marca']),
    categoria: texto(corpo['categoria']) as DadosEquipamento['categoria'],
    patrimonio: texto(corpo['patrimonio']).toUpperCase(),
    situacao: texto(corpo['situacao']) as DadosEquipamento['situacao'],
  };
}

function contem(busca: string | null, ...campos: string[]): boolean {
  const termo = (busca ?? '').trim().toUpperCase();
  return !termo || campos.some((c) => c.toUpperCase().includes(termo));
}

function proximo(codigos: string[]): string {
  return String(Math.max(0, ...codigos.map(Number)) + 1).padStart(6, '0');
}

function paginar<T>(itens: T[], query: URLSearchParams): Pagina<T> {
  const inteiro = (nome: string, padrao: number) =>
    Math.max(1, Math.trunc(Number(query.get(nome))) || padrao);
  const pagina = inteiro('page', 1);
  const tamanho = Math.min(100, inteiro('pageSize', 10));
  const fim = pagina * tamanho;
  return {
    items: itens.slice(fim - tamanho, fim),
    hasNext: fim < itens.length,
    total: itens.length,
  };
}
