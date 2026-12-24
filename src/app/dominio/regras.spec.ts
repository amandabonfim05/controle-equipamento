import { describe, expect, it } from 'vitest';

import { calcularSituacao, dataValida, paraIso, somarDias } from './regras';

describe('datas', () => {
  it('soma dias atravessando mês, ano e fevereiro bissexto', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2028-02-28', 1)).toBe('2028-02-29');
    expect(somarDias('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('usa o dia local, não o UTC', () => {
    expect(paraIso(new Date(2026, 11, 23, 23, 59))).toBe('2026-12-23');
  });

  it.each(['2027-02-30', '23/12/2026', '2026-1-1', '', null])('recusa a data %s', (data) => {
    expect(dataValida(data)).toBe(false);
  });
});

describe('situação do empréstimo', () => {
  const hoje = '2026-12-23';

  it.each([
    ['2026-12-24', '', 'ABERTO'],
    ['2026-12-23', '', 'ABERTO'],
    ['2026-12-22', '', 'ATRASADO'],
    ['2026-12-01', '2026-12-20', 'DEVOLVIDO'],
  ])('prevista %s e devolução "%s" resulta em %s', (dataPrevista, dataDevolucao, esperado) => {
    expect(calcularSituacao({ dataPrevista, dataDevolucao }, hoje)).toBe(esperado);
  });
});
