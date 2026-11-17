---
version: alpha
name: FiscalGuard
description: Painel de triagem de documentos fiscais com leitura rápida de resultados e acesso direto às evidências.
colors:
  primary: "#C62828"
  primary-hover: "#B71C1C"
  primary-soft: "#FDECEC"
  surface: "#FFFFFF"
  canvas: "#F8F9FA"
  text: "#171717"
  muted: "#6B7280"
  border: "#E5E7EB"
typography:
  sans:
    fontFamily: "Inter, system-ui, sans-serif"
rounded:
  control: "0.375rem"
  panel: "0.5rem"
spacing:
  sidebar: "14.5rem"
  header: "4rem"
  page: "1.5rem"
components:
  button: {}
  table: {}
  badge: {}
  metric: {}
---

# FiscalGuard

## Overview

A interface segue a organização de uma mesa de revisão fiscal. Indicadores na abertura ajudam a decidir quais documentos revisar. A tabela concentra o trabalho, com linha compacta e acesso direto à evidência.

O painel atende analistas de documentos fiscais brasileiros em português do Brasil. O uso principal é desktop, com navegação e ações completas em telas estreitas.

As três referências fornecem a hierarquia do painel, o acento vermelho e a estrutura da tabela. O stylesheet [globals.css](apps/web/app/globals.css) é a fonte de execução. Os nomes dos tokens registrados aqui correspondem aos sufixos das variáveis CSS `--color-*`, `--font-*`, `--radius-*` e `--spacing-*`. O teste de tokens verifica os valores compartilhados.

## Colors

Superfícies brancas sobre o fundo alternativo. Vermelho para identidade, seleção e ação primária. Badges de revisão usam âmbar, resultados sem achados usam verde e estados indisponíveis usam cinza com rótulo textual. Bordas e foco visível definem a hierarquia.

## Typography

Uma pilha sem serifa com Inter quando instalada e fonte de sistema como alternativa. Números em tabelas e indicadores usam algarismos tabulares. Somente identificadores técnicos usam monoespaçada.

## Layout

Sidebar de 232 px, cabeçalho de 64 px e área de conteúdo com 24 px de respiro. As métricas usam a mesma linha acima da tabela em telas largas. A navegação torna-se horizontal em telas estreitas e a tabela tem rolagem própria.

## Elevation & Depth

Bordas finas separam superfícies e grupos de dados. Cabeçalho e navegação usam superfícies planas.

## Shapes

Controles de 6 px, painéis de 8 px e badges arredondados. Ícones Lucide de traço, acompanhados de texto quando comunicam uma ação.

## Components

- Ação primária sólida, ação secundária contornada e links nas linhas.
- Tabelas com cabeçalho tonal, separadores de linhas e ação na última coluna.
- Seletores nativos para filtros curtos com menu do sistema.
- Respostas assíncronas usam mensagens junto ao contexto e foco de teclado visível.
- Gráficos recebem somente agregados consultados e têm rótulos numéricos equivalentes.
- Datas em horário de São Paulo, números em pt-BR e estados que descrevem o resultado da regra local.

## Do's and Don'ts

- Preserve o alinhamento entre métricas, títulos e tabela.
- Exponha o campo e os valores usados em cada achado.
- Reserve a cor de marca para ações principais e seleção.
- Use dados da API em indicadores, listagens e relatórios.
