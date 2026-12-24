export type Categoria = 'NOTEBOOK' | 'CELULAR' | 'HEADSET' | 'MONITOR' | 'OUTROS';

export type SituacaoEquipamento = '1' | '2' | '3' | '4';

export type SituacaoEmprestimo = 'ABERTO' | 'ATRASADO' | 'DEVOLVIDO';

export interface DadosEquipamento {
  descricao: string;
  marca: string;
  categoria: Categoria;
  patrimonio: string;
  situacao: SituacaoEquipamento;
}

export interface Equipamento extends DadosEquipamento {
  codigo: string;
}

export interface DadosEmprestimo {
  equipamento: string;
  colaborador: string;
  setor: string;
  dataPrevista: string;
  observacao: string;
}

export interface Emprestimo extends DadosEmprestimo {
  numero: string;
  descricaoEquipamento: string;
  dataEmprestimo: string;
  dataDevolucao: string;
  situacao: SituacaoEmprestimo;
}

export interface Pagina<T> {
  items: T[];
  hasNext: boolean;
  total: number;
}

export interface Resumo {
  disponiveis: number;
  emprestados: number;
  manutencao: number;
  atrasados: number;
  porCategoria: { categoria: Categoria; total: number; emprestados: number }[];
}

export interface ErroApi {
  code: string;
  message: string;
  detailedMessage: string;
}

export interface Consulta {
  page?: number;
  pageSize?: number;
  search?: string;
  situacao?: string;
  categoria?: string;
}

export const CATEGORIAS: { value: Categoria; label: string }[] = [
  { value: 'NOTEBOOK', label: 'Notebook' },
  { value: 'CELULAR', label: 'Celular' },
  { value: 'HEADSET', label: 'Headset' },
  { value: 'MONITOR', label: 'Monitor' },
  { value: 'OUTROS', label: 'Outros' },
];

export const SITUACOES_EQUIPAMENTO: { value: SituacaoEquipamento; label: string }[] = [
  { value: '1', label: 'Disponível' },
  { value: '2', label: 'Emprestado' },
  { value: '3', label: 'Em manutenção' },
  { value: '4', label: 'Baixado' },
];

export const SITUACOES_EMPRESTIMO: { value: SituacaoEmprestimo; label: string }[] = [
  { value: 'ABERTO', label: 'No prazo' },
  { value: 'ATRASADO', label: 'Atrasado' },
  { value: 'DEVOLVIDO', label: 'Devolvido' },
];
