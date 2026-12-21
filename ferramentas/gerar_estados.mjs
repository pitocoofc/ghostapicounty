// Gerador das divisões administrativas (estados, províncias, regiões...) do Global Explorer.
//
// Uso:
//   node ferramentas/gerar_estados.mjs                (baixa a base da internet)
//   node ferramentas/gerar_estados.mjs caminho.json   (usa uma base local)
//
// Gera:
//   estados/estados.json -> um registro por país (na ordem alfabética de país)
//                           com as divisões de primeiro nível em ordem alfabética.
//
// A base lida é o arquivo states.json do projeto countries-states-cities-database.
// Rode gerar_dados.mjs antes, pois este script usa o mapa.json como referência.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_URL = 'https://raw.githubusercontent.com/dr5hn/countries-states-cities-database/master/json/states.json';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAISES_DIR = path.join(RAIZ, 'paises');
const ESTADOS_DIR = path.join(RAIZ, 'estados');

// Tradução dos tipos de divisão administrativa para pt-BR.
const TIPOS_PT = {
  'province': 'província',
  'municipality': 'município',
  'county': 'condado',
  'district': 'distrito',
  'atoll': 'atol',
  'parish': 'freguesia',
  'dependency': 'dependência',
  'city': 'cidade',
  'region': 'região',
  'capital city': 'cidade capital',
  'territory': 'território',
  'state': 'estado',
  'autonomous republic': 'república autônoma',
  'governorate': 'província',
  'division': 'divisão',
  'oblast': 'oblast',
  'department': 'departamento',
  'special municipality': 'município especial',
  'entity': 'entidade',
  'town': 'cidade',
  'federal district': 'distrito federal',
  'autonomous municipality': 'município autônomo',
  'geographical region': 'região geográfica',
  'prefecture': 'prefeitura',
  'commune': 'comuna',
  'economic prefecture': 'prefeitura econômica',
  'autonomous region': 'região autônoma',
  'special administrative region': 'região administrativa especial',
  'capital district': 'distrito capital',
  'island': 'ilha',
  'rural municipality': 'município rural',
  'urban municipality': 'município urbano',
  'administration': 'administração',
  'metropolitan department': 'departamento metropolitano',
  'European collectivity': 'coletividade europeia',
  'metropolitan region': 'região metropolitana',
  'overseas region': 'região ultramarina',
  'overseas collectivity': 'coletividade ultramarina',
  'overseas territory': 'território ultramarino',
  'metropolitan collectivity with special status': 'coletividade metropolitana com estatuto especial',
  'overseas collectivity with special status': 'coletividade ultramarina com estatuto especial',
  'land': 'território',
  'administrative region': 'região administrativa',
  'regional unit': 'unidade regional',
  'self-governed part': 'parte autogovernada',
  'village': 'vila',
  'autonomous sector': 'setor autônomo',
  'city with county rights': 'cidade com direitos de condado',
  'union territory': 'território da união',
  'Special region': 'região especial',
  'geographical unit': 'unidade geográfica',
  'free municipal consortium': 'consórcio municipal livre',
  'metropolitan city': 'cidade metropolitana',
  'decentralized regional entity': 'entidade regional descentralizada',
  'autonomous province': 'província autônoma',
  'autonomous district': 'distrito autônomo',
  'state city': 'cidade-estado',
  'popularate': 'populado',
  'district municipality': 'município-distrito',
  'city municipality': 'município-cidade',
  'canton': 'cantão',
  'federal territory': 'território federal',
  'administrative atoll': 'atol administrativo',
  'local council': 'conselho local',
  'sheadings': 'sheading',
  'chain': 'cadeia de ilhas',
  'autonomous territorial unit': 'unidade territorial autônoma',
  'territorial unit': 'unidade territorial',
  'quarter': 'bairro',
  'special island authority': 'autoridade insular especial',
  'urban community': 'comunidade urbana',
  'capital territory': 'território da capital',
  'special city': 'cidade especial',
  'arctic region': 'região ártica',
  'administered area': 'área administrada',
  'federal capital territory': 'território federal da capital',
  'indigenous region': 'região indígena',
  'special geographic area': 'área geográfica especial',
  'voivodship': 'voivodia',
  'republic': 'república',
  'administrative territory': 'território administrativo',
  'autonomous city': 'cidade autônoma',
  'geographical entity': 'entidade geográfica',
  'area': 'área',
  'special self-governing province': 'província autogovernada especial',
  'integrated special city': 'cidade especial integrada',
  'special self-governing city': 'cidade autogovernada especial',
  'autonomous community': 'comunidade autônoma',
  'districts under republic administration': 'distritos sob administração da república',
  'metropolitan administration': 'administração metropolitana',
  'borough': 'distrito',
  'ward': 'distrito eleitoral',
  'town council': 'conselho municipal',
  'island council': 'conselho insular',
  'emirate': 'emirado',
  'council area': 'área de conselho',
  'london borough': 'distrito de Londres',
  'metropolitan district': 'distrito metropolitano',
  'unitary authority': 'autoridade unitária',
  'two-tier county': 'condado de dois níveis',
  'country': 'país',
  'outlying area': 'área periférica',
  'military postal region': 'região postal militar',
  'federal dependency': 'dependência federal',
  'administrative precinct': 'distrito administrativo',
};

const TIPOS_PT_MINUSCULO = Object.fromEntries(
  Object.entries(TIPOS_PT).map(([chave, valor]) => [chave.toLowerCase(), valor]),
);

const colador = new Intl.Collator('pt-BR', { sensitivity: 'base' });

function traduzirTipo(tipo) {
  const chave = String(tipo || '').trim();
  if (!chave) return 'divisão';
  return TIPOS_PT[chave] || TIPOS_PT_MINUSCULO[chave.toLowerCase()] || chave;
}

async function carregarBase(arquivoLocal) {
  if (arquivoLocal) return JSON.parse(fs.readFileSync(arquivoLocal, 'utf8'));
  const resposta = await fetch(BASE_URL);
  if (!resposta.ok) throw new Error(`Falha ao baixar a base de estados: HTTP ${resposta.status}`);
  return resposta.json();
}

function lerMapa() {
  const caminho = path.join(PAISES_DIR, 'mapa.json');
  if (!fs.existsSync(caminho)) {
    throw new Error('mapa.json não encontrado. Rode "node ferramentas/gerar_dados.mjs" antes.');
  }
  return JSON.parse(fs.readFileSync(caminho, 'utf8'));
}

async function main() {
  const base = await carregarBase(process.argv[2]);
  const mapa = lerMapa();

  // Agrupa as divisões pelo código ISO 2 do país.
  const porIso = new Map();
  for (const estado of base) {
    const iso = estado.country_code;
    if (!iso) continue;
    if (!porIso.has(iso)) porIso.set(iso, []);
    porIso.get(iso).push(estado);
  }

  const resultado = [];
  const semDivisoes = [];
  const tiposDesconhecidos = new Set();
  let totalEstados = 0;

  for (const pais of mapa) {
    const dados = JSON.parse(fs.readFileSync(path.join(PAISES_DIR, pais.arquivo), 'utf8'));
    const iso = dados.iso;
    const todas = porIso.get(iso) || [];
    // Usa o primeiro nível administrativo. Se o país não tiver nível 1, usa tudo o que houver.
    const nivel1 = todas.filter((e) => String(e.level) === '1');
    const usados = nivel1.length ? nivel1 : todas;

    const vistos = new Set();
    const estados = [];
    for (const e of usados) {
      const nome = String(e.translations?.['pt-BR'] || e.translations?.pt || e.name || '').trim();
      if (!nome) continue;
      const codigo = e.iso2 ? String(e.iso2).trim() : '';
      const chave = `${nome}|${codigo}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      if (e.type && !TIPOS_PT[String(e.type).trim()] && !TIPOS_PT_MINUSCULO[String(e.type).trim().toLowerCase()]) {
        tiposDesconhecidos.add(e.type);
      }
      const estado = {
        nome,
        tipo: traduzirTipo(e.type),
      };
      if (codigo) estado.codigo = codigo;
      if (typeof e.population === 'number' && e.population > 0) estado.populacao = e.population;
      estados.push(estado);
    }

    estados.sort((a, b) => colador.compare(a.nome, b.nome) || colador.compare(a.tipo, b.tipo));
    if (!estados.length) semDivisoes.push(`${iso} (${pais.nome})`);
    totalEstados += estados.length;

    resultado.push({ iso, nome: pais.nome, estados });
  }

  fs.mkdirSync(ESTADOS_DIR, { recursive: true });
  fs.writeFileSync(path.join(ESTADOS_DIR, 'estados.json'), JSON.stringify(resultado) + '\n', 'utf8');

  console.log(`OK: ${totalEstados} divisões em ${resultado.length - semDivisoes.length} países gravadas em ${path.join(ESTADOS_DIR, 'estados.json')}`);
  if (semDivisoes.length) console.log(`Sem divisões cadastradas: ${semDivisoes.join(', ')}`);
  if (tiposDesconhecidos.size) console.log(`Tipos sem tradução: ${[...tiposDesconhecidos].join(', ')}`);
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
