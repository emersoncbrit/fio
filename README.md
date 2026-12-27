# Fio

Editor de vídeo por blocos e conexões. Monte sequências, crie ramificações, salve fluxos reutilizáveis e exporte a saída ativa. O processamento de mídia acontece no navegador.

## Rodar no computador

Com Python 3 instalado, execute na raiz do projeto

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Abra [o editor local](http://127.0.0.1:8080) no Chrome atualizado. Use localhost ou HTTPS para os recursos de mídia do navegador. A disponibilidade de MP4 e WebM depende dos codecs instalados.

## Projetos e personalização

- **Meus projetos** abre na inicialização e pelo ícone de pasta. Busque pelo nome ou primeiro bloco, filtre rascunhos e recupere a versão anterior como cópia. As capas aparecem ao salvar novamente.
- **Ana** permite ouvir antes de aplicar. Para nomes e siglas, use **Ajustar pronúncia** com um par por linha, como `YouTube = iutúbi`. O ajuste só afeta a voz, mantendo a escrita original na legenda. A naturalidade varia conforme o texto.
- **Estilo das legendas** altera a saída ativa. Pulso e Karaokê estimam o tempo por palavra dentro do trecho. O tamanho usa como referência o lado menor de 720 px. As fontes Anton, Lora e Montserrat estão empacotadas localmente com suas licenças em `dist/fonts`.

## Criar

- Adicione vídeos ou imagens e conecte os blocos na ordem desejada.
- Em **Ativar Ana**, escreva o texto para gerar narração em português brasileiro e legendas. Você pode adicionar uma imagem ao bloco depois.
- Em **Bloco**, revise legendas e cortes. Em **Projeto**, ajuste o áudio, os filtros e a proporção.
- Após exportar, use o **Fio SEO Studio** para revisar o título e a descrição. A pontuação é uma heurística local.
- Faça backup pelo menu do projeto. O arquivo `.fio` inclui as mídias pessoais. Os rascunhos ficam vinculados ao navegador e ao endereço usado.

## Desenvolvimento

Com Node.js 24, npm, Bash e FFmpeg disponíveis, execute na raiz

```sh
npm ci
bash build.sh
for test in tests/*.mjs; do node "$test" || exit 1; done
```

O script recompila a interface e o reconhecimento de fala. Preserve os demais arquivos de `dist/`, incluindo modelos, fontes, workers e avisos de licença. Para hospedagem estática, sirva a pasta `dist/` completa. Consulte [créditos da voz](dist/ana/credits.txt) e os avisos em [dist/speech](dist/speech).
