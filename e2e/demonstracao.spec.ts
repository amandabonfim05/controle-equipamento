import { expect, Page, test } from '@playwright/test';

const linha = (page: Page, texto: string) => page.getByRole('row').filter({ hasText: texto });
const indicador = (page: Page, id: string) => page.locator(`[data-indicador="${id}"] .valor`);

let errosDoNavegador: string[];
test.beforeEach(({ page }) => {
  errosDoNavegador = [];
  page.on('pageerror', (e) => errosDoNavegador.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errosDoNavegador.push(m.text()));
});
test.afterEach(() => expect(errosDoNavegador).toEqual([]));

test('painel mostra os totais e leva à lista filtrada', async ({ page }) => {
  await page.goto('/');
  await expect(indicador(page, 'disponiveis')).toHaveText('7');
  await expect(indicador(page, 'atrasados')).toHaveText('2');
  await page.locator('[data-indicador="atrasados"]').getByText('Ver lista').click();
  await expect(page).toHaveURL(/emprestimos\?situacao=ATRASADO/);
  await expect(linha(page, 'Davi Modelo')).toBeVisible();
  await expect(linha(page, 'Fábio Fictício')).toHaveCount(0);
});

test('empresta, continua gravado após recarregar e devolve com defeito', async ({ page }) => {
  await page.goto('/#/emprestimos');
  await page.getByRole('button', { name: 'Novo empréstimo' }).click();
  const modal = page.locator('.po-modal');

  await modal.getByRole('button', { name: 'Emprestar' }).click();
  await expect(
    page.getByText('Preencha os campos obrigatórios com valores válidos.'),
  ).toBeVisible();

  await modal.locator('po-combo input').first().pressSequentially('NB-0002');
  await page.getByText('NB-0002 - Notebook 15 pol. 32 GB').click();
  await modal.locator('po-input[name="colaborador"] input').fill('Ana Teste');
  await modal.locator('po-input[name="setor"] input').fill('TI');
  const amanha = new Date(Date.now() + 86_400_000).toLocaleDateString('pt-BR');
  await modal.locator('po-datepicker input').first().pressSequentially(amanha);
  await modal.locator('po-input[name="observacao"] input').click();
  await modal.getByRole('button', { name: 'Emprestar' }).click();
  await expect(page.getByText('Empréstimo 000008 registrado.')).toBeVisible();
  await expect(modal).toBeHidden();

  await page.reload();
  await expect(linha(page, 'Ana Teste')).toContainText('No prazo');

  await linha(page, 'Ana Teste').getByText('Devolver').click();
  await page.getByText('Voltou com defeito').click();
  await page.getByRole('button', { name: 'Confirmar devolução' }).click();
  await expect(linha(page, 'Ana Teste')).toContainText('Devolvido');

  await page.goto('/#/equipamentos?situacao=3');
  await expect(linha(page, 'NB-0002')).toContainText('Em manutenção');
});

test('cadastro: inclui, edita, recusa patrimônio repetido e exclui', async ({ page }) => {
  await page.goto('/#/equipamentos');
  const modal = page.locator('.po-modal');
  const preencher = async (campo: string, valor: string) =>
    modal.locator(`po-input[name="${campo}"] input`).fill(valor);

  await page.getByRole('button', { name: 'Novo equipamento' }).click();
  await preencher('descricao', 'Tablet 10 pol.');
  await preencher('patrimonio', 'NB-0001');
  await modal.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Já existe equipamento com o patrimônio NB-0001.')).toBeVisible();

  await preencher('patrimonio', 'TB-0001');
  await modal.getByRole('button', { name: 'Salvar' }).click();
  await expect(modal).toBeHidden();

  const busca = page.getByPlaceholder('Buscar por descrição');
  await busca.fill('TB-0001');
  await busca.press('Enter');
  await expect(linha(page, 'Tablet 10 pol.')).toContainText('Disponível');

  const acao = async (nome: string) => {
    await linha(page, 'TB-0001')
      .locator('.po-table-column-actions, .po-table-single-action')
      .first()
      .click();
    await page.getByText(nome, { exact: true }).last().click();
  };
  await acao('Editar');
  await preencher('descricao', 'Tablet 11 pol.');
  await modal.getByRole('button', { name: 'Salvar' }).click();
  await expect(linha(page, 'Tablet 11 pol.')).toBeVisible();

  await acao('Excluir');
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Nenhum equipamento encontrado')).toBeVisible();
});

test('lista: carrega mais, filtra e volta para todas', async ({ page }) => {
  await page.goto('/#/equipamentos');
  await expect(linha(page, 'HS-0003')).toBeVisible();
  await expect(linha(page, 'OT-0002')).toHaveCount(0);
  await page.getByRole('button', { name: 'Carregar mais' }).click();
  await expect(linha(page, 'OT-0002')).toBeVisible();

  const filtro = page.locator('po-select[name="filtroSituacao"] select');
  await filtro.selectOption({ label: 'Baixado' });
  await expect(linha(page, 'CL-0003')).toBeVisible();
  await expect(linha(page, 'HS-0003')).toHaveCount(0);
  await filtro.selectOption({ label: 'Todas' });
  await expect(linha(page, 'HS-0003')).toBeVisible();
});

test('restaura os dados de exemplo', async ({ page }) => {
  await page.goto('/#/emprestimos');
  await linha(page, 'Davi Modelo').getByText('Devolver').click();
  await page.getByRole('button', { name: 'Confirmar devolução' }).click();
  await expect(linha(page, 'Davi Modelo')).toContainText('Devolvido');
  await page.getByText('Restaurar dados de exemplo').click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(linha(page, 'Davi Modelo')).toContainText('Atrasado');
});

test('cabe na tela do celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const rota of ['painel', 'emprestimos', 'equipamentos']) {
    await page.goto(`/#/${rota}`);
    await expect(page.locator('po-table')).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sobra, rota).toBeLessThanOrEqual(0);
  }
});
