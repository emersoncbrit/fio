# Validação do Fio

Para executar os testes de processamento, use Node.js e FFmpeg com o filtro ebur128.

```sh
node tests/cuts.mjs
node tests/mix.mjs
node tests/meter.mjs
```

Para compilar, instale o ambiente com npm ci e execute bash build.sh. O diretório de publicação é dist. Mantenha os arquivos de teste e gravações pessoais fora de dist.

## Verificação de lançamento em navegador

1. Salvar dois projetos homônimos, abrir cada um e recuperar uma versão antiga. Abrir uma cópia do projeto em duas abas, editar separadamente e verificar a permanência dos dois rascunhos.
2. Trocar uma imagem da demonstração por mídia local e recarregar após a confirmação do rascunho. Importar outro clipe e verificar os quatro blocos. Testar desfazer e refazer.
3. Fazer backup .fio, restaurar como cópia e verificar mídias, ordem, ajustes, cortes restaurados e volumes. Excluir um bloco, conferir desfazer e a limpeza posterior. Preservar ativos compartilhados.
4. Importar simultaneamente três lotes com um arquivo inválido entre mídias válidas. Verificar fila e ordem. Usar toque, arraste, setas e Enter para trocar conexões.
5. Importar faixa 5.1 com tons diferentes no centro e nas laterais. Confirmar os dois sinais em cada saída estéreo. Repetir com o centro isolado. Verificar que falhas de leitura bloqueiam a saída até decisão explícita.
6. Usar duas sequências com flashes e pulsos de áudio coincidentes. Medir cada transição após os cortes em MP4 e WebM. A tolerância é um quadro a 24 fps. Testar pausa, busca, retomada e cancelamento.
7. Conferir entrada 4K, amostras a 44,1 e 48 kHz, saídas horizontal, vertical e quadrada. Medir em aparelhos reais com material de fala natural e registrar duração, codec, pico de memória e tempo de renderização.
