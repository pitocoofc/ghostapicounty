// Gerador dos dados de países do Global Explorer.
//
// Uso:
//   node ferramentas/gerar_dados.mjs                (baixa a base da internet)
//   node ferramentas/gerar_dados.mjs caminho.json   (usa uma base local)
//
// Gera:
//   paises/<slug>.json  -> um arquivo por país (195 países)
//   paises/mapa.json    -> índice usado pela busca e pela grade do site

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  NOMES, NOMES_OFICIAIS, CAPITAIS, IDIOMAS, MOEDAS, TELEFONE, ALIASES,
  SUBREGIOES, ORDEM_CONTINENTES,
} from './dados_pt.mjs';
import { DESCRICOES } from './descricoes.mjs';

const BASE_URL = 'https://raw.githubusercontent.com/restcountries/restcountries/master/src/main/resources/countriesV3.1.json';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAISES_DIR = path.join(RAIZ, 'paises');

// 193 membros da ONU + Vaticano + Palestina (a base marca Guiné-Bissau como não membro por engano).
const EXTRAS_ONU = new Set(['GW']);
const NAO_MEMBROS_ONU = new Set(['VA', 'PS']);

const normalizar = (str) => String(str || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const slug = (nome) => normalizar(nome).replace(/ /g, '_');

const idiomaDisplay = new Intl.DisplayNames(['pt-BR'], { type: 'language' });
const moedaDisplay = new Intl.DisplayNames(['pt-BR'], { type: 'currency' });

function traduzirIdioma(codigo) {
  if (IDIOMAS[codigo]) return IDIOMAS[codigo];
  const nome = idiomaDisplay.of(codigo);
  return nome && nome !== codigo ? nome : codigo;
}

function traduzirMoeda(codigo) {
  if (MOEDAS[codigo]) return MOEDAS[codigo];
  const nome = moedaDisplay.of(codigo);
  return nome && nome !== codigo ? nome : codigo;
}

function formatarTelefone(idd, cca2) {
  if (TELEFONE[cca2]) return TELEFONE[cca2];
  if (!idd || !idd.root) return '';
  const sufixos = (idd.suffixes || []).filter((s) => s !== '');
  if (sufixos.length === 1) return idd.root + sufixos[0];
  return idd.root;
}

function dominioInternet(tld) {
  const lista = Array.isArray(tld) ? tld : [];
  const ascii = lista.find((t) => /^[a-z0-9.-]+$/i.test(t));
  return ascii || lista[0] || '';
}

async function carregarBase(arquivoLocal) {
  if (arquivoLocal) return JSON.parse(fs.readFileSync(arquivoLocal, 'utf8'));
  const resposta = await fetch(BASE_URL);
  if (!resposta.ok) throw new Error(`Falha ao baixar a base de dados: HTTP ${resposta.status}`);
  return resposta.json();
}

function lerArquivosAtuais() {
  const porNome = new Map();
  if (!fs.existsSync(PAISES_DIR)) return porNome;
  for (const arquivo of fs.readdirSync(PAISES_DIR)) {
    if (!arquivo.endsWith('.json') || arquivo === 'mapa.json') continue;
    try {
      const dados = JSON.parse(fs.readFileSync(path.join(PAISES_DIR, arquivo), 'utf8'));
      if (dados.nome) porNome.set(dados.nome, dados);
    } catch {
      // Ignora arquivos inválidos; eles serão regravados.
    }
  }
  return porNome;
}

async function main() {
  const base = await carregarBase(process.argv[2]);
  const atuais = lerArquivosAtuais();

  const paisesBase = base.filter((c) => c.unMember || EXTRAS_ONU.has(c.cca2) || NAO_MEMBROS_ONU.has(c.cca2));
  if (paisesBase.length !== 195) {
    console.warn(`Aviso: a base retornou ${paisesBase.length} países (esperado: 195).`);
  }

  // Nome em pt-BR de todos os países (inclusive territórios), para listar vizinhos.
  const nomePorIso3 = new Map();
  for (const c of base) {
    nomePorIso3.set(c.cca3, NOMES[c.cca2] || c.translations?.por?.common || c.name.common);
  }

  const registros = [];
  const faltamDescricoes = [];

  for (const c of paisesBase) {
    const nome = NOMES[c.cca2] || c.translations?.por?.common || c.name.common;
    const antigo = atuais.get(nome);
    const descricao = antigo?.descricao || DESCRICOES[c.cca2];
    if (!descricao) faltamDescricoes.push(`${c.cca2} (${nome})`);

    const continenteInfo = SUBREGIOES[c.subregion] || { continente: c.region, subregiao: c.subregion };
    const capital = CAPITAIS[c.cca2]
      || (antigo?.capital && String(antigo.capital).trim())
      || (c.capital || []).join(' / ')
      || 'N/A';
    const nomeOficial = NOMES_OFICIAIS[c.cca2]
      || (antigo?.nome_oficial && String(antigo.nome_oficial).trim())
      || c.translations?.por?.official
      || c.name.official;

    const idiomas = c.languages ? Object.keys(c.languages).map(traduzirIdioma) : [];
    const moedas = c.currencies
      ? Object.entries(c.currencies).map(([codigo, m]) =>
          `${traduzirMoeda(codigo)} (${m.symbol || codigo} · ${codigo})`)
      : [];

    const vizinhos = (c.borders || [])
      .map((iso3) => nomePorIso3.get(iso3) || iso3)
      .sort((a, b) => a.localeCompare(b, 'pt-BR'));

    const registro = {
      nome,
      nome_oficial: nomeOficial,
      bandeira: `https://flagcdn.com/w640/${c.cca2.toLowerCase()}.png`,
      capital,
      continente: continenteInfo.continente,
      subregiao: continenteInfo.subregiao,
      populacao: typeof c.population === 'number' ? c.population : null,
      area_km2: typeof c.area === 'number' ? (c.area >= 10 ? Math.round(c.area) : c.area) : null,
      moeda: moedas.join(' / ') || 'N/A',
      idiomas,
      fuso_horario: c.timezones || [],
      codigo_telefonico: formatarTelefone(c.idd, c.cca2),
      dominio_internet: dominioInternet(c.tld),
      iso: c.cca2,
      iso3: c.cca3,
      sem_litoral: Boolean(c.landlocked),
      membro_onu: c.unMember || EXTRAS_ONU.has(c.cca2),
      paises_vizinhos: vizinhos,
      descricao: descricao || '',
    };

    const tags = new Set();
    for (const t of [
      nome,
      c.name.common,
      c.translations?.eng?.common,
      c.cca2,
      c.cca3,
      ...(ALIASES[c.cca2] || []),
    ]) {
      const n = normalizar(t);
      if (n) tags.add(n);
    }

    registros.push({ registro, arquivo: `${slug(nome)}.json`, tags: [...tags] });
  }

  if (faltamDescricoes.length) {
    throw new Error('Faltam descrições para: ' + faltamDescricoes.join(', '));
  }

  // Ordena por continente e depois por nome.
  registros.sort((a, b) => {
    const ca = ORDEM_CONTINENTES.indexOf(a.registro.continente);
    const cb = ORDEM_CONTINENTES.indexOf(b.registro.continente);
    if (ca !== cb) return (ca === -1 ? 99 : ca) - (cb === -1 ? 99 : cb);
    return a.registro.nome.localeCompare(b.registro.nome, 'pt-BR');
  });

  fs.mkdirSync(PAISES_DIR, { recursive: true });

  const arquivosGerados = new Set(['mapa.json']);
  for (const { registro, arquivo } of registros) {
    fs.writeFileSync(path.join(PAISES_DIR, arquivo), JSON.stringify(registro, null, 2) + '\n', 'utf8');
    arquivosGerados.add(arquivo);
  }

  // Remove arquivos antigos que não fazem mais parte da lista.
  for (const arquivo of fs.readdirSync(PAISES_DIR)) {
    if (arquivo.endsWith('.json') && !arquivosGerados.has(arquivo)) {
      fs.unlinkSync(path.join(PAISES_DIR, arquivo));
    }
  }

  const mapa = registros.map(({ registro, arquivo, tags }) => ({
    nome: registro.nome,
    arquivo,
    bandeira: registro.bandeira,
    continente: registro.continente,
    capital: registro.capital,
    tags,
  }));
  fs.writeFileSync(path.join(PAISES_DIR, 'mapa.json'), JSON.stringify(mapa, null, 2) + '\n', 'utf8');

  console.log(`OK: ${registros.length} países gerados em ${PAISES_DIR}`);
  const resumo = {};
  for (const { registro } of registros) resumo[registro.continente] = (resumo[registro.continente] || 0) + 1;
  for (const continente of ORDEM_CONTINENTES) console.log(`  ${continente}: ${resumo[continente] || 0}`);
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
