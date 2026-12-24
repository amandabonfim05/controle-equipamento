# Controle de Equipamentos

**Português** | [English](README.en.md)

Controle de empréstimo de notebooks, celulares, headsets e outros equipamentos de uma empresa fictícia.
As telas usam **Angular com PO UI** e a API é escrita em **TL++ (AdvPL)** para o Protheus.

![Painel com totais, gráfico por categoria e devoluções atrasadas](docs/imagens/painel.png)

## O que faz

- Painel com disponíveis, emprestados, em manutenção e atrasados
- Cadastro de equipamentos, com busca, filtros e paginação
- Empréstimo com prazo de até 90 dias e devolução, com opção de enviar para manutenção
- Regras: só empresta o que está disponível, patrimônio não se repete e quem tem histórico não é excluído

![Lista de empréstimos](docs/imagens/emprestimos.png)

## Demonstração sem Protheus

Como quase ninguém tem um Protheus à mão, a versão de demonstração troca a rede por uma **API simulada**
que roda no navegador, com as mesmas rotas, o mesmo JSON e os mesmos erros da API em TL++.

```mermaid
flowchart LR
  T[Telas PO UI] --> S[ApiService]
  S -->|versão demonstração| M[API simulada<br>navegador]
  S -->|versão Protheus| R[REST em TL++]
  R --> G[CeqRegras]
  R --> V[CeqServico]
  V --> Z[(ZZ1 e ZZ2)]
```

| Parte | Situação |
|---|---|
| Telas e API simulada | Cobertas por testes automatizados |
| Versão Protheus das telas | Testada contra um REST falso (endereço, token e mensagens de erro) |
| Fontes TL++ | Conferidos por script e pelo pré-compilador da TOTVS. **Ainda não compilados nem executados em um Protheus** |

## Rodar

Precisa do Node.js 22.

```bash
npm ci
npm start
```

Abra http://localhost:4200.

## Testar

```bash
npm test                          # regras e API simulada
npm run test:tlpp                 # confere os fontes TL++ com a simulação e o dicionário
npx playwright install chromium   # só na primeira vez
npm run test:e2e                  # gera as duas versões e testa no navegador
```

## Instalar no Protheus

1. Crie as tabelas de [protheus/dicionario](protheus/dicionario/README.md).
2. Compile os fontes de `protheus/fontes`.
3. Rode `npm run build:protheus`, copie `dist/protheus/browser` para uma pasta chamada
   `controle-equipamentos`, compacte a pasta em `.zip`, troque a extensão para `.app` e compile o arquivo.
4. Inclua a rotina `U_CEQAPP` no menu. É preciso ter o REST do Protheus ativo.

O banco precisa aceitar `OFFSET ... FETCH`: SQL Server 2012, Oracle 12c, PostgreSQL ou mais novos.

## Pastas

| Pasta | Conteúdo |
|---|---|
| `src/app/paginas` | Telas |
| `src/app/dominio` | Modelos e regras de negócio |
| `src/app/simulacao` | API simulada e dados de exemplo |
| `src/app/plataforma` | O que muda entre a demonstração e o Protheus |
| `protheus/fontes` | API, regras e acesso ao banco em TL++ |
| `e2e` | Testes no navegador |

Os arquivos `.tlpp` ficam em Windows-1252 na sua pasta, como o Protheus espera. O `.gitattributes` faz a conversão.

## Aviso

Projeto pessoal de estudo. Empresa, pessoas, marcas e patrimônios são inventados.
Protheus, TL++ e PO UI são da TOTVS, que não tem relação com este projeto.
