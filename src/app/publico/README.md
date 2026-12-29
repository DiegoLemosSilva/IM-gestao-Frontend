# Formulários públicos

Tudo que é aberto ao público (sem login) fica nesta pasta. A área logada fica em `../gestao/`.

## Estrutura

```
publico/
  publico.routes.ts            rotas dos formulários (carregadas só quando acessadas)
  compartilhado/               itens reutilizados por todos os formulários
    telefone.ts                máscara e validação de telefone
  dinamica-de-culto/           rota /dinamicadeculto
    dinamica-de-culto.component.ts
  dna-imagine/                 (futuro) rota /dnaimagine
  lista-de-presenca/           (futuro) rota /listadepresenca
```

## Regras

- Uma pasta por formulário, com o mesmo nome da rota em kebab-case (`dna-imagine`).
- A rota é em minúsculas e sem hífen: `/dinamicadeculto`, `/dnaimagine`, `/listadepresenca`.
- O componente se chama `<Nome>Component` e fica em `<nome>/<nome>.component.ts`.
- O que se repete entre formulários vai para `compartilhado/`. Cada formulário traz só os campos e regras dele.
- As chamadas à API ficam em métodos do `core/api.service.ts`, agrupados por formulário.
- Tipos e rótulos novos ficam em `core/api.models.ts`.

## Como adicionar um formulário

1. Confirme que a API tem o endpoint do formulário. (DNA Imagine e Lista de presença ainda não têm.)
2. Crie a pasta `publico/<nome>/` e o componente, usando `dinamica-de-culto` como modelo.
3. Adicione os métodos de envio e consulta no `ApiService`.
4. Registre a rota em `publico.routes.ts` (há exemplos comentados no arquivo).
5. Rode `npm run build` e teste em `/<rota>`.

## Raiz e rotas desconhecidas

A raiz `/` e qualquer rota inexistente caem na área de gestão: sem login vão para `/login`, com login para `/atendimentos`.
