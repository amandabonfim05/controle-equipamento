import { expect, test } from '@playwright/test';

const REST = 'http://localhost:4999/rest';
const TOKEN = `x.${Buffer.from(JSON.stringify({ exp: 9_999_999_999, userid: '000000' })).toString('base64')}.x`;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    ({ rest, token }) => {
      sessionStorage['ERPAPPCONFIG'] = JSON.stringify({
        productLine: 'Protheus',
        api_baseUrl: rest,
      });
      sessionStorage['ERPTOKEN'] = JSON.stringify({
        access_token: token,
        expires_in: 3600,
      });
    },
    { rest: REST, token: TOKEN },
  );
});

test('chama o REST com token e mostra a resposta', async ({ page }) => {
  let autorizacao: string | undefined;
  await page.route(`${REST}/**`, async (rota) => {
    const req = rota.request();
    const cabecalhos = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (req.method() === 'OPTIONS') {
      return rota.fulfill({ status: 204, headers: cabecalhos });
    }
    if (!req.url().includes('/controle-equipamentos/v1/equipamentos')) {
      return rota.fulfill({ status: 200, headers: cabecalhos, json: {} });
    }
    autorizacao = req.headers()['authorization'];
    return rota.fulfill({
      headers: cabecalhos,
      json: {
        items: [
          {
            codigo: '1',
            descricao: 'Vindo do REST',
            marca: '',
            categoria: 'OUTROS',
            patrimonio: 'X1',
            situacao: '1',
          },
        ],
        hasNext: false,
        total: 1,
      },
    });
  });
  await page.goto('/#/equipamentos');
  await expect(page.getByText('Vindo do REST')).toBeVisible();
  await expect(page.getByText('Restaurar dados de exemplo')).toHaveCount(0);
  expect(autorizacao).toBe(`Bearer ${TOKEN}`);
});

test('mostra o erro devolvido pelo servidor', async ({ page }) => {
  await page.route(`${REST}/**`, (rota) =>
    rota.fulfill({
      status: 500,
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      json: {
        code: 'CEQ500',
        message: 'Não foi possível concluir a operação.',
        detailedMessage: '',
      },
    }),
  );
  await page.goto('/#/equipamentos');
  await expect(page.getByText('Não foi possível concluir a operação.').first()).toBeVisible();
});
