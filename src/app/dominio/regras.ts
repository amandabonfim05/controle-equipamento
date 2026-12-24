import {
  CATEGORIAS,
  DadosEmprestimo,
  DadosEquipamento,
  Equipamento,
  SituacaoEmprestimo,
} from './modelos';

export const PRAZO_MAXIMO_DIAS = 90;

export class ErroNegocio extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly detailedMessage = '',
  ) {
    super(message);
  }
}

export function paraIso(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

export function somarDias(iso: string, dias: number): string {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia + dias)).toISOString().slice(0, 10);
}

export function dataValida(iso: unknown): iso is string {
  return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) && somarDias(iso, 0) === iso;
}

export function calcularSituacao(
  emprestimo: { dataPrevista: string; dataDevolucao: string },
  hoje: string,
): SituacaoEmprestimo {
  if (emprestimo.dataDevolucao) {
    return 'DEVOLVIDO';
  }
  return hoje > emprestimo.dataPrevista ? 'ATRASADO' : 'ABERTO';
}

function exigirTexto(valor: string, rotulo: string, maximo: number): void {
  if (!valor) {
    throw new ErroNegocio(400, 'CEQ001', `Informe o campo ${rotulo}.`);
  }
  limitarTexto(valor, rotulo, maximo);
}

function limitarTexto(valor: string, rotulo: string, maximo: number): void {
  if (valor.length > maximo) {
    throw new ErroNegocio(400, 'CEQ002', `O campo ${rotulo} aceita até ${maximo} caracteres.`);
  }
}

export function validarEquipamento(
  dados: DadosEquipamento,
  outros: Equipamento[],
  atual?: Equipamento,
): void {
  exigirTexto(dados.descricao, 'Descrição', 40);
  limitarTexto(dados.marca, 'Marca', 30);
  exigirTexto(dados.patrimonio, 'Patrimônio', 15);
  if (!CATEGORIAS.some((c) => c.value === dados.categoria)) {
    throw new ErroNegocio(400, 'CEQ003', 'Categoria inválida.');
  }
  if (!['1', '2', '3', '4'].includes(dados.situacao)) {
    throw new ErroNegocio(400, 'CEQ004', 'Situação inválida.');
  }
  const emprestado = atual?.situacao === '2';
  if (emprestado !== (dados.situacao === '2')) {
    throw new ErroNegocio(
      409,
      'CEQ005',
      'A situação Emprestado só muda pelo empréstimo ou pela devolução.',
    );
  }
  if (outros.some((e) => e.patrimonio === dados.patrimonio && e.codigo !== atual?.codigo)) {
    throw new ErroNegocio(
      409,
      'CEQ006',
      `Já existe equipamento com o patrimônio ${dados.patrimonio}.`,
    );
  }
}

export function validarEmprestimo(
  dados: DadosEmprestimo,
  equipamento: Equipamento | undefined,
  hoje: string,
): void {
  exigirTexto(dados.colaborador, 'Colaborador', 40);
  exigirTexto(dados.setor, 'Setor', 30);
  limitarTexto(dados.observacao, 'Observação', 100);
  if (!dataValida(dados.dataPrevista)) {
    throw new ErroNegocio(400, 'CEQ007', 'Informe uma data prevista de devolução válida.');
  }
  if (dados.dataPrevista < hoje) {
    throw new ErroNegocio(400, 'CEQ008', 'A devolução prevista não pode ser anterior a hoje.');
  }
  if (dados.dataPrevista > somarDias(hoje, PRAZO_MAXIMO_DIAS)) {
    throw new ErroNegocio(
      400,
      'CEQ009',
      `O prazo máximo do empréstimo é de ${PRAZO_MAXIMO_DIAS} dias.`,
    );
  }
  if (!equipamento) {
    throw new ErroNegocio(404, 'CEQ010', 'Equipamento não encontrado.');
  }
  if (equipamento.situacao !== '1') {
    throw new ErroNegocio(
      409,
      'CEQ011',
      'Este equipamento não está disponível.',
      `${equipamento.descricao} (${equipamento.patrimonio}) está emprestado, em manutenção ou baixado.`,
    );
  }
}
