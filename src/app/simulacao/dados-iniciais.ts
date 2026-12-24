import { Equipamento } from '../dominio/modelos';
import { somarDias } from '../dominio/regras';
import { EmprestimoGravado } from './api-simulada';

export function dadosIniciais(hoje: string): {
  equipamentos: Equipamento[];
  emprestimos: EmprestimoGravado[];
} {
  const eq = (
    codigo: string,
    descricao: string,
    marca: string,
    categoria: Equipamento['categoria'],
    patrimonio: string,
    situacao: Equipamento['situacao'],
  ): Equipamento => ({ codigo, descricao, marca, categoria, patrimonio, situacao });

  const emp = (
    numero: string,
    equipamento: string,
    colaborador: string,
    setor: string,
    retirada: number,
    prevista: number,
    devolucao?: number,
    observacao = '',
  ): EmprestimoGravado => ({
    numero,
    equipamento,
    colaborador,
    setor,
    observacao,
    dataEmprestimo: somarDias(hoje, retirada),
    dataPrevista: somarDias(hoje, prevista),
    dataDevolucao: devolucao === undefined ? '' : somarDias(hoje, devolucao),
  });

  return {
    equipamentos: [
      eq('000001', 'Notebook 14 pol. 16 GB', 'Aurora', 'NOTEBOOK', 'NB-0001', '2'),
      eq('000002', 'Notebook 15 pol. 32 GB', 'Aurora', 'NOTEBOOK', 'NB-0002', '1'),
      eq('000003', 'Notebook 14 pol. 8 GB', 'Vento', 'NOTEBOOK', 'NB-0003', '3'),
      eq('000004', 'Notebook 13 pol. ultrafino', 'Vento', 'NOTEBOOK', 'NB-0004', '2'),
      eq('000005', 'Celular corporativo 128 GB', 'Lume', 'CELULAR', 'CL-0001', '2'),
      eq('000006', 'Celular corporativo 128 GB', 'Lume', 'CELULAR', 'CL-0002', '1'),
      eq('000007', 'Celular corporativo 64 GB', 'Lume', 'CELULAR', 'CL-0003', '4'),
      eq('000008', 'Headset USB com microfone', 'Eco', 'HEADSET', 'HS-0001', '2'),
      eq('000009', 'Headset USB com microfone', 'Eco', 'HEADSET', 'HS-0002', '1'),
      eq('000010', 'Headset sem fio', 'Eco', 'HEADSET', 'HS-0003', '1'),
      eq('000011', 'Monitor 24 pol.', 'Prisma', 'MONITOR', 'MN-0001', '1'),
      eq('000012', 'Monitor 27 pol.', 'Prisma', 'MONITOR', 'MN-0002', '2'),
      eq('000013', 'Projetor portátil', 'Prisma', 'OUTROS', 'OT-0001', '1'),
      eq('000014', 'Leitor de código de barras', 'Traço', 'OUTROS', 'OT-0002', '1'),
    ],
    emprestimos: [
      emp('000001', '000013', 'Bianca Teste', 'Marketing', -40, -33, -34, 'Evento externo'),
      emp('000002', '000009', 'Caio Exemplo', 'Atendimento', -35, -20, -18),
      emp('000003', '000001', 'Davi Modelo', 'Comercial', -30, -5, undefined, 'Visita a clientes'),
      emp('000004', '000005', 'Elisa Amostra', 'Logística', -20, -2),
      emp('000005', '000008', 'Fábio Fictício', 'Atendimento', -10, 3),
      emp('000006', '000012', 'Gabi Protótipo', 'Design', -6, 15),
      emp('000007', '000004', 'Heitor Ensaio', 'Financeiro', -1, 30, undefined, 'Trabalho remoto'),
    ],
  };
}
