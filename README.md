# Global Explorer

Atlas interativo das nações, feito em HTML, CSS e JavaScript puros (sem dependências).
O site mostra informações de **195 países**: os 193 membros da ONU, mais o Vaticano e a Palestina.

## Funcionalidades

- Busca por nome, sigla (ISO 2 e ISO 3), capital, nome em inglês e apelidos (ex.: "EUA", "UK", "Holanda").
- Sugestões com navegação pelo teclado (setas, Enter e Esc).
- Filtro por continente e grade com todos os países em ordem alfabética.
- Tela de **Estados**: 3.750 estados, províncias e outras divisões de primeiro nível de 194 países,
  com busca por estado, tipo, código, capital ou país, filtro por continente, seletor de país,
  população e área nos cards. O Vaticano não tem divisões cadastradas.
- Card de detalhes do estado com: país, tipo de divisão, capital, população (com ano), área,
  fuso horário, coordenadas, códigos, nome nativo, descrição e links para a Wikipédia e o Wikidata,
  além do atalho para abrir o país.
- Botão "País aleatório".
- Card de detalhes com: nome oficial, capital, continente, sub-região, população, área,
  moeda, idiomas, fuso horário, código telefônico, domínio de internet, códigos ISO,
  acesso ao mar, países vizinhos, descrição e quantidade de divisões administrativas
  (com atalho para ver os estados do país).

## Estrutura

```
index.html                  Página única do site
paises/
  mapa.json                 Índice usado pela busca e pela grade (ordem alfabética)
  <pais>.json               Um arquivo por país (195 arquivos)
estados/
  estados.json              Divisões de primeiro nível de cada país
ferramentas/
  gerar_dados.mjs           Gera todos os arquivos de paises/ a partir da base pública
  gerar_estados.mjs         Gera estados/estados.json a partir da base pública
  dados_pt.mjs              Nomes, capitais, idiomas, moedas e apelidos em pt-BR
  descricoes.mjs            Descrições em pt-BR dos países adicionados
LICENSE                     Licença GPL-3.0
```

## Como rodar localmente

O site usa `fetch` para ler os arquivos JSON, então precisa de um servidor local
(não abra o `index.html` direto pelo sistema de arquivos).

```bash
# com Python
python -m http.server 8080

# ou com Node.js
npx serve .
```

Depois abra `http://localhost:8080` no navegador.

## Formato de um país

```json
{
  "nome": "Brasil",
  "nome_oficial": "República Federativa do Brasil",
  "bandeira": "https://flagcdn.com/w640/br.png",
  "capital": "Brasília",
  "continente": "América do Sul",
  "subregiao": "América do Sul",
  "populacao": 213421037,
  "area_km2": 8515767,
  "moeda": "Real brasileiro (R$ · BRL)",
  "idiomas": ["português"],
  "fuso_horario": ["UTC-05:00", "UTC-04:00", "UTC-03:00", "UTC-02:00"],
  "codigo_telefonico": "+55",
  "dominio_internet": ".br",
  "iso": "BR",
  "iso3": "BRA",
  "sem_litoral": false,
  "membro_onu": true,
  "paises_vizinhos": ["Argentina", "Bolívia", "..."],
  "descricao": "..."
}
```

## Como regenerar ou editar os dados

Os arquivos da pasta `paises/` são gerados por um script. Para editar um país,
ajuste os mapas em `ferramentas/` e rode o gerador novamente:

```bash
node ferramentas/gerar_dados.mjs
```

O script baixa a base pública do projeto
[restcountries](https://github.com/restcountries/restcountries) e grava os 195
arquivos e o `mapa.json`. As descrições dos 80 países originais são preservadas
automaticamente; os países novos usam `ferramentas/descricoes.mjs`.

Também é possível usar um arquivo local da base:

```bash
node ferramentas/gerar_dados.mjs caminho/para/countriesV3.1.json
```

Para regenerar os estados (rode depois do gerador de países, pois ele usa o `mapa.json`):

```bash
node ferramentas/gerar_estados.mjs
# ou com um arquivo local
node ferramentas/gerar_estados.mjs caminho/para/states.json
```

O script baixa o arquivo `states.json` do projeto
[countries-states-cities-database](https://github.com/dr5hn/countries-states-cities-database),
separa as divisões de primeiro nível de cada um dos 195 países, traduz os nomes e tipos
para pt-BR quando há tradução disponível e grava `estados/estados.json` em ordem alfabética.
Em seguida, completa área, população (com ano), capital e descrição com dados do
[Wikidata](https://www.wikidata.org) e da Wikipédia em português.

## Formato de `estados/estados.json`

```json
[
  {
    "iso": "BR",
    "nome": "Brasil",
    "estados": [
      {
        "nome": "Acre",
        "tipo": "estado",
        "codigo": "AC",
        "iso3166_2": "BR-AC",
        "populacao": 830018,
        "populacao_ano": 2022,
        "area_km2": 164124,
        "capital": "Rio Branco",
        "fuso_horario": "America/Rio_Branco",
        "latitude": -9.0479,
        "longitude": -70.5265,
        "descricao": "...",
        "wikipedia": "https://pt.wikipedia.org/wiki/Acre",
        "wikidata": "Q40780"
      }
    ]
  }
]
```

## Créditos

- Bandeiras: [FlagCDN](https://flagcdn.com)
- Dados base: [REST Countries](https://github.com/restcountries/restcountries), [countries-states-cities-database](https://github.com/dr5hn/countries-states-cities-database), [Wikidata](https://www.wikidata.org) e [Wikipédia em português](https://pt.wikipedia.org)
- Projeto original: [pitocoofc/ghostapicounty](https://github.com/pitocoofc/ghostapicounty)

## Licença
 GNU AFFERO GENERAL PUBLIC LICENSE
                       Version 3, 19 November 2007
