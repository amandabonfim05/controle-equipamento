# Equipment Control

[Português](README.md) | **English**

Loan tracking for laptops, phones, headsets and other equipment at a fictional company.
The screens use **Angular with PO UI**, and the API is written in **TL++ (AdvPL)** for Protheus, the ERP by TOTVS.
The interface and the code are in Brazilian Portuguese.

![Dashboard with totals, a chart by category and overdue returns](docs/imagens/painel.png)

## Features

- Dashboard with available, loaned, under maintenance and overdue items
- Equipment records with search, filters and pagination
- Loans of up to 90 days and returns, with the option to send the item to maintenance
- Rules: only available items can be loaned, asset tags are unique, and items with loan history cannot be deleted

![Loan list](docs/imagens/emprestimos.png)

## Demo without Protheus

Since few people have a Protheus server at hand, the demo version replaces the network with a **simulated API**
that runs in the browser, with the same routes, JSON and business errors as the TL++ API.

```mermaid
flowchart LR
  T[PO UI screens] --> S[ApiService]
  S -->|demo version| M[Simulated API<br>browser]
  S -->|Protheus version| R[REST in TL++]
  R --> G[CeqRegras<br>business rules]
  R --> V[CeqServico<br>data access]
  V --> Z[(ZZ1 and ZZ2)]
```

| Part | Status |
|---|---|
| Screens and simulated API | Covered by automated tests |
| Protheus version of the screens | Tested against a fake REST server (address, token and error messages) |
| TL++ sources | Checked by a script and by the TOTVS precompiler. **Not yet compiled or run on a Protheus server** |

## Run

Requires Node.js 22.

```bash
npm ci
npm start
```

Open http://localhost:4200.

## Test

```bash
npm test                          # business rules and simulated API
npm run test:tlpp                 # checks the TL++ sources against the simulation and the data dictionary
npx playwright install chromium   # first time only
npm run test:e2e                  # builds both versions and tests them in the browser
```

## Install on Protheus

1. Create the tables described in [protheus/dicionario](protheus/dicionario/README.md) (in Portuguese).
2. Compile the sources in `protheus/fontes`.
3. Run `npm run build:protheus`, copy `dist/protheus/browser` to a folder named
   `controle-equipamentos`, compress the folder as `.zip`, change the extension to `.app` and compile the file.
4. Add the `U_CEQAPP` routine to the menu. The Protheus REST service must be running.

The database must support `OFFSET ... FETCH`: SQL Server 2012, Oracle 12c, PostgreSQL or later.

## Folders

| Folder | Contents |
|---|---|
| `src/app/paginas` | Screens |
| `src/app/dominio` | Models and business rules |
| `src/app/simulacao` | Simulated API and sample data |
| `src/app/plataforma` | What changes between the demo and Protheus |
| `protheus/fontes` | API, rules and database access in TL++ |
| `e2e` | Browser tests |

The `.tlpp` files are kept in Windows-1252 in your working folder, as Protheus expects. `.gitattributes` handles the conversion.

## Notice

Personal study project. The company, people, brands and asset tags are made up.
Protheus, TL++ and PO UI belong to TOTVS, which is not affiliated with this project.
