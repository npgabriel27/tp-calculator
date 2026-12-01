# tp-calculator
Calculadora de ofertas de papel higiênico: mostra qual pacote rende mais **metros por real** (m/R$).

App: https://npgabriel27.github.io/tp-calculator/

Detalhes e regras em [PLANO.md](PLANO.md).

## Instalar no iPhone

Abra o link no Safari → Compartilhar → **Adicionar à Tela de Início**.

## Rodar localmente

Não há build. Sirva a pasta com qualquer servidor estático, por exemplo:

```sh
python -m http.server 8000
```

e abra http://localhost:8000.

## Publicar no GitHub Pages

Settings → Pages → *Deploy from a branch* → `main` / `/ (root)`.

Ao publicar mudanças, aumente `VERSAO` em `sw.js` para os aparelhos descartarem o cache antigo.

## Backup no Google Sheets

O app sincroniza sempre com a planilha **db-tp-calculator** do Drive, sem nenhuma configuração no celular.
A URL do Apps Script fica fixa em [sync.js](sync.js) e o ID da planilha em [apps-script/Code.gs](apps-script/Code.gs).

- **Primeira sincronização** (instalação nova ou dados apagados pelo iOS): se o aparelho estiver vazio, o app baixa tudo da planilha. Se tiver dados, envia tudo e baixa a união.
- Depois disso, cada alteração vai para a planilha assim que há conexão.

A URL é pública, como o resto do repositório. Quem a encontrar consegue ler e alterar a db-tp-calculator, e só ela.
Se algo for estragado, use o histórico de versões do Sheets (**Arquivo → Histórico de versões**).

### Configurar o script (uma vez)

1. Abra a db-tp-calculator → **Extensões → Apps Script**. Cole o conteúdo de [apps-script/Code.gs](apps-script/Code.gs) e salve.
2. Rode a função `criarAbas` uma vez e autorize o acesso.
3. **Implantar → Nova implantação → App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
4. Copie a URL que termina em `/exec` para `URL_SCRIPT` em [sync.js](sync.js) e publique.

Ao alterar o `Code.gs`, faça **Implantar → Gerenciar implantações → Editar → Nova versão** para manter a mesma URL.
