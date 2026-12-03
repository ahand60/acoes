# Integração do PEC-G ao portal modular Ações Internacionais

A estrutura original do projeto foi preservada: `index.html` continua sendo a página
principal Jekyll e as seções permanecem em `_includes/` e os conteúdos de dados em
`_data/`.

## O que foi acrescentado
- `_includes/site-nav.html`: navegação principal com menu de acesso ao guia PEC-G.
- `_includes/pecg-destaque.html`: seção-resumo de estudantes estrangeiros e PEC-G.
- `documentos/estrangeiros.html`: guia completo, com sistemas do IFSP, documentação,
  relato, moradia, mapas/transporte, jornada documental e FAQ.
- `css/estrangeiros.css`, `js/site-nav.js` e `js/i18n-estrangeiros.js`: recursos do guia.
- `Manual PEC-G Itamaraty.pdf`: manual referenciado pelo guia.

## Integração
O `index.html` apenas chama os novos includes, sem incorporar o conteúdo deles.
Os módulos existentes de atividades, parcerias, eventos, editais, depoimentos e
rodapé foram mantidos.

## Publicação
Faça o commit de todo o conteúdo deste pacote no repositório GitHub Pages.
A página do guia estará em `documentos/estrangeiros.html`.
