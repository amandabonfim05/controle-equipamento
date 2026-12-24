import { readdirSync, readFileSync } from 'node:fs';

const problemas = [];
const PASTA = 'protheus/fontes/';
const fontes = readdirSync(PASTA)
  .filter((nome) => nome.endsWith('.tlpp'))
  .map((nome) => {
    const bytes = readFileSync(PASTA + nome);
    try {
      const comoUtf8 = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      if (/[^\x00-\x7f]/.test(comoUtf8)) {
        problemas.push(`${nome}: está em UTF-8; o Protheus espera Windows-1252`);
        return { nome, texto: comoUtf8 };
      }
    } catch {}
    return { nome, texto: new TextDecoder('windows-1252').decode(bytes) };
  });
const tudo = fontes.map((f) => f.texto).join('\n');

const BLOCOS = [
  [/^if\b/, /^endif\b/],
  [/^for\b/, /^next\b/],
  [/^while\b/, /^enddo\b/],
  [/^do case\b/, /^endcase\b/],
  [/^try\b/, /^endtry\b/],
  [/^begin transaction\b/, /^end transaction\b/],
];
for (const { nome, texto } of fontes) {
  const pilha = [];
  const semComentarios = texto.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ''));
  semComentarios.split('\n').forEach((bruta, i) => {
    const linha = bruta.trim().toLowerCase();
    BLOCOS.forEach(([abre, fecha], tipo) => {
      if (abre.test(linha)) pilha.push(tipo);
      if (fecha.test(linha) && pilha.pop() !== tipo)
        problemas.push(`${nome}:${i + 1}: bloco fechado fora de ordem`);
    });
    if (/^return\b/.test(linha) && !/^\s/.test(bruta) && pilha.length) {
      problemas.push(`${nome}:${i + 1}: função termina com bloco aberto`);
      pilha.length = 0;
    }
  });
}

const dicionario = readFileSync('protheus/dicionario/README.md', 'utf8');
const declarados = new Set([...dicionario.matchAll(/^\| (ZZ\d_\w+) \|/gm)].map((m) => m[1]));
const usados = new Set([...tudo.matchAll(/\bZZ\d_[A-Z]+/g)].map((m) => m[0]));
for (const campo of usados)
  if (!declarados.has(campo)) problemas.push(`campo fora do dicionário: ${campo}`);
for (const campo of declarados) {
  if (campo.length > 10) problemas.push(`campo com mais de 10 caracteres: ${campo}`);
  if (!usados.has(campo)) problemas.push(`campo do dicionário sem uso: ${campo}`);
}

const rotasTlpp = [
  ...tudo.matchAll(/@(\w+)\(endpoint="\/controle-equipamentos\/v1\/([^"]+)"/g),
].map((m) => `${m[1].toUpperCase()} ${m[2].replaceAll('/', ' ')}`);
const simulada = readFileSync('src/app/simulacao/api-simulada.ts', 'utf8');
const rotasTs = [...simulada.matchAll(/case '((?:GET|POST|PUT|DELETE) [^']+)'/g)].map((m) => m[1]);
comparar('rota', rotasTlpp, rotasTs);

const regras = readFileSync('src/app/dominio/regras.ts', 'utf8') + simulada;
const errosTs = [...regras.matchAll(/ErroNegocio\(\s*(\d+),\s*'(CEQ\d+)',\s*(['`])(.*?)\3/g)].map(
  (m) => `${m[1]} ${m[2]} ${m[4].replace(/\$\{.*?\}/g, '#')}`,
);
const errosTlpp = [...tudo.matchAll(/:erro\((\d+), "(CEQ\d+)", ((?:"[^"]*"|[^,"\n])+)/g)].map(
  (m) =>
    `${m[1]} ${m[2]} ${m[3]
      .replace(/\)$/, '')
      .split(' + ')
      .map((p) => (/^"/.test(p) ? p.slice(1, -1) : '#'))
      .join('')}`,
);
comparar(
  'erro',
  errosTlpp.filter((e) => !/CEQ(015|016|500)/.test(e)),
  errosTs.filter((e) => !/CEQ404/.test(e)),
);

function comparar(tipo, tlpp, ts) {
  for (const x of new Set(tlpp)) if (!ts.includes(x)) problemas.push(`${tipo} só no TL++: ${x}`);
  for (const x of new Set(ts))
    if (!tlpp.includes(x)) problemas.push(`${tipo} só na simulação: ${x}`);
  if (!tlpp.length) problemas.push(`nenhum(a) ${tipo} encontrado(a) no TL++`);
}

if (problemas.length) {
  console.error(problemas.join('\n'));
  process.exit(1);
}
console.log(
  `TL++ conferido: ${fontes.length} fontes, ${usados.size} campos, ${rotasTlpp.length} rotas, ${new Set(errosTlpp).size} erros.`,
);
