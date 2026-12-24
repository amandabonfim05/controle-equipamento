# Dicionário de dados

Crie as tabelas pelo Configurador (SIGACFG). Antes, confira se ZZ1 e ZZ2 estão livres no seu ambiente.

## ZZ1 - Equipamentos (compartilhamento conforme a empresa; sugestão: exclusiva)

| Campo | Tipo | Tamanho | Título | Conteúdo |
|---|---|---|---|---|
| ZZ1_FILIAL | C | igual ao do ambiente | Filial | |
| ZZ1_CODIGO | C | 6 | Código | Gerado por GetSXENum |
| ZZ1_DESCRI | C | 40 | Descrição | |
| ZZ1_MARCA | C | 30 | Marca | |
| ZZ1_CATEG | C | 10 | Categoria | NOTEBOOK, CELULAR, HEADSET, MONITOR ou OUTROS |
| ZZ1_PATRIM | C | 15 | Patrimônio | Único por filial |
| ZZ1_SITUAC | C | 1 | Situação | 1=Disponível;2=Emprestado;3=Em manutenção;4=Baixado |

| Índice | Chave |
|---|---|
| 1 | ZZ1_FILIAL+ZZ1_CODIGO |
| 2 | ZZ1_FILIAL+ZZ1_PATRIM |

## ZZ2 - Empréstimos (mesmo compartilhamento da ZZ1)

| Campo | Tipo | Tamanho | Título | Conteúdo |
|---|---|---|---|---|
| ZZ2_FILIAL | C | igual ao do ambiente | Filial | |
| ZZ2_NUMERO | C | 6 | Número | Gerado por GetSXENum |
| ZZ2_EQUIP | C | 6 | Equipamento | ZZ1_CODIGO |
| ZZ2_COLAB | C | 40 | Colaborador | |
| ZZ2_SETOR | C | 30 | Setor | |
| ZZ2_DTEMP | D | 8 | Retirada | |
| ZZ2_DTPREV | D | 8 | Prevista | |
| ZZ2_DTDEV | D | 8 | Devolução | Vazia enquanto o item está emprestado |
| ZZ2_OBS | C | 100 | Observação | |

| Índice | Chave |
|---|---|
| 1 | ZZ2_FILIAL+ZZ2_NUMERO |
| 2 | ZZ2_FILIAL+ZZ2_EQUIP |
