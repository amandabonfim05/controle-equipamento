import { beforeEach, describe, expect, it } from 'vitest';

import { Emprestimo, Equipamento, Pagina, Resumo } from '../dominio/modelos';
import { ErroNegocio } from '../dominio/regras';
import { ApiSimulada, Armazenamento } from './api-simulada';

const HOJE = new Date(2026, 11, 23, 10);

describe('ApiSimulada', () => {
  let gravado: string | null;
  let armazenamento: Armazenamento;
  let api: ApiSimulada;

  const chamar = <T>(rota: string, corpo?: unknown): T => {
    const [metodo, url] = rota.split(' ');
    const [caminho, query] = url.split('?');
    return api.atender(metodo, caminho, new URLSearchParams(query), corpo).body as T;
  };
  const erro = (rota: string, corpo?: unknown): string => {
    try {
      chamar(rota, corpo);
    } catch (e) {
      return `${(e as ErroNegocio).status} ${(e as ErroNegocio).code}`;
    }
    return 'sem erro';
  };
  const equipamento = (codigo: string) =>
    chamar<Pagina<Equipamento>>('GET /equipamentos?pageSize=100').items.find(
      (e) => e.codigo === codigo,
    );

  const novoEquipamento = {
    descricao: 'Tablet',
    marca: '',
    categoria: 'OUTROS',
    patrimonio: 'ot-0099',
    situacao: '1',
  };
  const novoEmprestimo = {
    equipamento: '000002',
    colaborador: 'Ana Teste',
    setor: 'TI',
    dataPrevista: '2026-12-30',
    observacao: '',
  };

  beforeEach(() => {
    gravado = null;
    armazenamento = { ler: () => gravado, gravar: (c) => (gravado = c) };
    api = new ApiSimulada(armazenamento, () => HOJE);
  });

  it('mantém os dados de exemplo coerentes: emprestado se e só se há empréstimo aberto', () => {
    const abertos = chamar<Pagina<Emprestimo>>('GET /emprestimos?pageSize=100')
      .items.filter((e) => !e.dataDevolucao)
      .map((e) => e.equipamento);
    const emprestados = chamar<Pagina<Equipamento>>('GET /equipamentos?situacao=2').items.map(
      (e) => e.codigo,
    );
    expect(new Set(abertos)).toEqual(new Set(emprestados));
    expect(abertos).toHaveLength(emprestados.length);
  });

  describe('equipamentos', () => {
    it('inclui com código novo e patrimônio em maiúsculas', () => {
      expect(chamar<Equipamento>('POST /equipamentos', novoEquipamento)).toMatchObject({
        codigo: '000015',
        patrimonio: 'OT-0099',
      });
    });

    it.each([
      ['400 CEQ001', { descricao: '   ' }],
      ['400 CEQ002', { descricao: 'x'.repeat(41) }],
      ['400 CEQ003', { categoria: 'CARRO' }],
      ['400 CEQ004', { situacao: '9' }],
      ['409 CEQ005', { situacao: '2' }],
      ['409 CEQ006', { patrimonio: 'nb-0001' }],
    ])('recusa com %s', (esperado, mudanca) => {
      expect(erro('POST /equipamentos', { ...novoEquipamento, ...mudanca })).toBe(esperado);
    });

    it('altera mantendo o próprio patrimônio', () => {
      const alterado = { ...equipamento('000002'), descricao: 'Notebook novo' };
      expect(chamar<Equipamento>('PUT /equipamentos/000002', alterado).descricao).toBe(
        'Notebook novo',
      );
    });

    it('não deixa tirar da situação Emprestado pelo cadastro', () => {
      expect(erro('PUT /equipamentos/000001', { ...equipamento('000001'), situacao: '1' })).toBe(
        '409 CEQ005',
      );
    });

    it('exclui só quem nunca foi emprestado', () => {
      expect(erro('DELETE /equipamentos/000013')).toBe('409 CEQ012');
      chamar('DELETE /equipamentos/000014');
      expect(equipamento('000014')).toBeUndefined();
      expect(erro('DELETE /equipamentos/000014')).toBe('404 CEQ010');
    });

    it('pagina e soma os filtros', () => {
      const p1 = chamar<Pagina<Equipamento>>('GET /equipamentos?page=1&pageSize=10');
      const p2 = chamar<Pagina<Equipamento>>('GET /equipamentos?page=2&pageSize=10');
      expect([p1.items.length, p1.hasNext, p1.total]).toEqual([10, true, 14]);
      expect([p2.items.length, p2.hasNext]).toEqual([4, false]);
      expect(chamar<Pagina<Equipamento>>('GET /equipamentos?search=aurora&situacao=1').total).toBe(
        1,
      );
    });
  });

  describe('empréstimos', () => {
    it('empresta e marca o equipamento', () => {
      expect(chamar<Emprestimo>('POST /emprestimos', novoEmprestimo)).toMatchObject({
        numero: '000008',
        dataEmprestimo: '2026-12-23',
        situacao: 'ABERTO',
      });
      expect(equipamento('000002')?.situacao).toBe('2');
      expect(erro('POST /emprestimos', novoEmprestimo)).toBe('409 CEQ011');
    });

    it.each([
      ['400 CEQ001', { setor: '' }],
      ['400 CEQ007', { dataPrevista: '2027-02-30' }],
      ['400 CEQ008', { dataPrevista: '2026-12-22' }],
      ['400 CEQ009', { dataPrevista: '2027-03-24' }],
      ['404 CEQ010', { equipamento: '999999' }],
      ['409 CEQ011', { equipamento: '000003' }],
    ])('recusa com %s', (esperado, mudanca) => {
      expect(erro('POST /emprestimos', { ...novoEmprestimo, ...mudanca })).toBe(esperado);
    });

    it('aceita os dois limites do prazo: hoje e 90 dias', () => {
      expect(erro('POST /emprestimos', { ...novoEmprestimo, dataPrevista: '2026-12-23' })).toBe(
        'sem erro',
      );
      expect(
        erro('POST /emprestimos', {
          ...novoEmprestimo,
          equipamento: '000006',
          dataPrevista: '2027-03-23',
        }),
      ).toBe('sem erro');
    });

    it('devolve uma única vez e libera o equipamento', () => {
      expect(chamar<Emprestimo>('POST /emprestimos/000003/devolucao', {})).toMatchObject({
        situacao: 'DEVOLVIDO',
        dataDevolucao: '2026-12-23',
      });
      expect(equipamento('000001')?.situacao).toBe('1');
      expect(erro('POST /emprestimos/000003/devolucao', {})).toBe('409 CEQ014');
      expect(erro('POST /emprestimos/999999/devolucao', {})).toBe('404 CEQ013');
    });

    it('envia para manutenção quando volta com defeito', () => {
      chamar('POST /emprestimos/000003/devolucao', { manutencao: true });
      expect(equipamento('000001')?.situacao).toBe('3');
    });
  });

  it('atualiza o resumo depois da devolução de um atrasado', () => {
    expect(chamar<Resumo>('GET /resumo')).toMatchObject({
      disponiveis: 7,
      emprestados: 5,
      manutencao: 1,
      atrasados: 2,
    });
    chamar('POST /emprestimos/000003/devolucao', {});
    expect(chamar<Resumo>('GET /resumo')).toMatchObject({
      disponiveis: 8,
      emprestados: 4,
      manutencao: 1,
      atrasados: 1,
    });
  });

  it('guarda as mudanças e ignora armazenamento corrompido', () => {
    chamar('POST /emprestimos', novoEmprestimo);
    api = new ApiSimulada(armazenamento, () => HOJE);
    expect(equipamento('000002')?.situacao).toBe('2');
    gravado = '{quebrado';
    api = new ApiSimulada(armazenamento, () => HOJE);
    expect(equipamento('000002')?.situacao).toBe('1');
  });

  it('responde 404 para rota desconhecida', () => {
    expect(erro('GET /nada')).toBe('404 CEQ404');
    expect(erro('POST /emprestimos/000003/devolucao/extra')).toBe('404 CEQ404');
  });
});
