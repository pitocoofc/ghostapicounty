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
// Área, população (com ano), capital e descrição vêm do Wikidata e da Wikipédia em português.
// Rode gerar_dados.mjs antes, pois este script usa o mapa.json como referência.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_URL = 'https://raw.githubusercontent.com/dr5hn/countries-states-cities-database/master/json/states.json';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAISES_DIR = path.join(RAIZ, 'paises');
const ESTADOS_DIR = path.join(RAIZ, 'estados');
const WIKIDATA_SPARQL = 'https://query.wikidata.org/sparql';
const WIKIPEDIA_API = 'https://pt.wikipedia.org/w/api.php';
const AGENTE = 'GlobalExplorer/1.0 (https://github.com/pitocoofc/ghostapicounty)';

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

// Países lusófonos: o nome em português já é o nome nativo.
const PAISES_LUSOFONOS = new Set(['BR', 'PT', 'AO', 'MZ', 'CV', 'GW', 'ST', 'TL']);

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

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function buscarJson(url, opcoes = {}, tentativas = 4) {
  for (let tentativa = 1; ; tentativa += 1) {
    try {
      const resposta = await fetch(url, {
        ...opcoes,
        headers: { 'User-Agent': AGENTE, ...(opcoes.headers || {}) },
        signal: AbortSignal.timeout(90000),
      });
      if (resposta.status === 429 || resposta.status >= 500) {
        throw new Error(`HTTP ${resposta.status}`);
      }
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      return await resposta.json();
    } catch (erro) {
      if (tentativa >= tentativas) throw erro;
      await esperar(1500 * tentativa);
    }
  }
}

function valorNumerico(binding) {
  if (!binding) return null;
  const n = Number(binding.value);
  return Number.isFinite(n) ? n : null;
}

// Busca área, população, capital e artigo da Wikipédia em pt para uma lista de QIDs.
async function consultarWikidata(qids) {
  const linhas = [];
  const LOTE = 100;
  for (let i = 0; i < qids.length; i += LOTE) {
    const lote = qids.slice(i, i + LOTE);
    const consulta = `SELECT ?item ?area ?pop ?popAno ?capitalLabel ?artigo WHERE {
  VALUES ?item { ${lote.map((q) => `wd:${q}`).join(' ')} }
  OPTIONAL { ?item wdt:P2046 ?area. }
  OPTIONAL { ?item p:P1082 ?st. ?st ps:P1082 ?pop. OPTIONAL { ?st pq:P585 ?popAno. } }
  OPTIONAL { ?item wdt:P36 ?capital. }
  OPTIONAL { ?artigo schema:about ?item; schema:isPartOf <https://pt.wikipedia.org/>. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". }
}`;
    const url = `${WIKIDATA_SPARQL}?format=json&query=${encodeURIComponent(consulta)}`;
    const dados = await buscarJson(url, { headers: { Accept: 'application/sparql-results+json' } });
    for (const b of dados.results?.bindings || []) {
      linhas.push({
        qid: (b.item?.value || '').split('/').pop(),
        area: valorNumerico(b.area),
        pop: valorNumerico(b.pop),
        popAno: b.popAno?.value ? Number(b.popAno.value.slice(0, 4)) : null,
        capital: b.capitalLabel?.value || '',
        artigo: b.artigo?.value || '',
      });
    }
    process.stdout.write(`  Wikidata ${Math.min(i + LOTE, qids.length)}/${qids.length}\r`);
  }
  process.stdout.write('\n');
  return linhas;
}

// Agrupa as linhas do Wikidata por QID e escolhe os melhores valores.
function resumirWikidata(linhas) {
  const mapa = new Map();
  for (const linha of linhas) {
    if (!linha.qid) continue;
    let item = mapa.get(linha.qid);
    if (!item) {
      item = { area: null, pop: null, popAno: null, capital: '', artigo: '' };
      mapa.set(linha.qid, item);
    }
    if (linha.area !== null && item.area === null) item.area = linha.area;
    if (linha.capital && !item.capital) item.capital = linha.capital;
    if (linha.artigo && !item.artigo) item.artigo = linha.artigo;
    if (linha.pop !== null && linha.pop > 0) {
      const melhor = item.pop === null
        || (linha.popAno || 0) > (item.popAno || 0)
        || ((linha.popAno || 0) === (item.popAno || 0) && linha.pop > item.pop);
      if (melhor) {
        item.pop = linha.pop;
        item.popAno = linha.popAno;
      }
    }
  }
  return mapa;
}

function dividirEmFrases(texto, limite) {
  const limpo = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!limpo) return '';
  if (limpo.length <= limite) return limpo;
  const corte = limpo.slice(0, limite);
  const fim = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('.\n'));
  if (fim > limite * 0.5) return corte.slice(0, fim + 1).trim();
  const espaco = corte.lastIndexOf(' ');
  return (espaco > 0 ? corte.slice(0, espaco) : corte).trim() + '…';
}

function tituloDoArtigo(url) {
  const partes = String(url).split('/wiki/');
  return decodeURIComponent(partes[partes.length - 1] || '').replace(/_/g, ' ');
}

// Busca o resumo inicial de cada artigo da Wikipédia em pt.
async function buscarResumos(artigos) {
  const resumos = new Map();
  const LOTE = 20;
  for (let i = 0; i < artigos.length; i += LOTE) {
    const lote = artigos.slice(i, i + LOTE);
    const titulos = lote.map(tituloDoArtigo);
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      prop: 'extracts',
      exintro: '1',
      explaintext: '1',
      exlimit: String(LOTE),
      redirects: '1',
      titles: titulos.join('|'),
    });
    const dados = await buscarJson(`${WIKIPEDIA_API}?${params.toString()}`);
    const redirecionados = new Map();
    for (const r of dados.query?.redirects || []) redirecionados.set(r.to, r.from);
    for (const pagina of Object.values(dados.query?.pages || {})) {
      if (typeof pagina.extract !== 'string') continue;
      const resumo = dividirEmFrases(pagina.extract, 300);
      if (!resumo) continue;
      resumos.set(pagina.title, resumo);
      const original = redirecionados.get(pagina.title);
      if (original) resumos.set(original, resumo);
    }
    process.stdout.write(`  Wikipédia ${Math.min(i + LOTE, artigos.length)}/${artigos.length}\r`);
  }
  process.stdout.write('\n');
  return resumos;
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

  // Monta a lista bruta de países e estados.
  const brutos = [];
  const semDivisoes = [];
  const tiposDesconhecidos = new Set();
  const qids = new Set();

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
      const qid = e.wikiDataId && /^Q\d+$/.test(e.wikiDataId) ? e.wikiDataId : '';
      if (qid) qids.add(qid);
      estados.push({ origem: e, nome, codigo, qid });
    }

    if (!estados.length) semDivisoes.push(`${iso} (${pais.nome})`);
    brutos.push({ iso, nome: pais.nome, estados });
  }

  console.log(`Consultando Wikidata para ${qids.size} divisões...`);
  const wikidata = resumirWikidata(await consultarWikidata([...qids]));

  const artigos = [...new Set(
    [...wikidata.values()].map((item) => item.artigo).filter(Boolean),
  )];
  console.log(`Buscando resumos na Wikipédia em português (${artigos.length} artigos)...`);
  const resumos = await buscarResumos(artigos);

  const resultado = [];
  let totalEstados = 0;
  let comArea = 0;
  let comPopulacao = 0;

  for (const pais of brutos) {
    const estados = [];
    for (const { origem: e, nome, codigo, qid } of pais.estados) {
      const wd = qid ? wikidata.get(qid) : null;
      const estado = {
        nome,
        tipo: traduzirTipo(e.type),
      };
      if (codigo) estado.codigo = codigo;
      const iso3166 = String(e.iso3166_2 || '').trim();
      if (iso3166) estado.iso3166_2 = iso3166;
      const nativo = String(e.native || '').trim();
      if (nativo && nativo.toLowerCase() !== nome.toLowerCase() && !PAISES_LUSOFONOS.has(pais.iso)) {
        estado.nome_nativo = nativo;
      }

      const popBase = typeof e.population === 'number' && e.population > 0 ? Math.round(e.population) : null;
      const popWd = wd && wd.pop !== null ? Math.round(wd.pop) : null;
      const populacao = popWd ?? popBase;
      if (populacao !== null) {
        estado.populacao = populacao;
        if (wd && wd.pop !== null && wd.popAno) estado.populacao_ano = wd.popAno;
        comPopulacao += 1;
      }

      if (wd && wd.area !== null && wd.area > 0) {
        estado.area_km2 = wd.area >= 10 ? Math.round(wd.area) : Math.round(wd.area * 10) / 10;
        comArea += 1;
      }
      if (wd && wd.capital) estado.capital = wd.capital;

      const fuso = String(e.timezone || '').trim();
      if (fuso) estado.fuso_horario = fuso;

      const lat = Number(e.latitude);
      const lon = Number(e.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0)) {
        estado.latitude = Math.round(lat * 10000) / 10000;
        estado.longitude = Math.round(lon * 10000) / 10000;
      }

      if (wd && wd.artigo) {
        estado.wikipedia = wd.artigo;
        const resumo = resumos.get(tituloDoArtigo(wd.artigo));
        if (resumo) estado.descricao = resumo;
      }
      if (qid) estado.wikidata = qid;

      estados.push(estado);
    }

    estados.sort((a, b) => colador.compare(a.nome, b.nome) || colador.compare(a.tipo, b.tipo));
    totalEstados += estados.length;

    resultado.push({ iso: pais.iso, nome: pais.nome, estados });
  }

  fs.mkdirSync(ESTADOS_DIR, { recursive: true });
  fs.writeFileSync(path.join(ESTADOS_DIR, 'estados.json'), JSON.stringify(resultado) + '\n', 'utf8');

  console.log(`OK: ${totalEstados} divisões em ${resultado.length - semDivisoes.length} países gravadas em ${path.join(ESTADOS_DIR, 'estados.json')}`);
  console.log(`  Com população: ${comPopulacao} | com área: ${comArea}`);
  if (semDivisoes.length) console.log(`Sem divisões cadastradas: ${semDivisoes.join(', ')}`);
  if (tiposDesconhecidos.size) console.log(`Tipos sem tradução: ${[...tiposDesconhecidos].join(', ')}`);
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
