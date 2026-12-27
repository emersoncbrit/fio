set -e
node_modules/.bin/esbuild app.js --bundle --minify --outfile=dist/app.js
node_modules/.bin/esbuild speech.js --bundle --format=esm --alias:onnxruntime-web=onnxruntime-web/wasm --minify --outfile=dist/speech-worker.js
