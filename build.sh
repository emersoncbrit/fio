set -e
node_modules/.bin/esbuild app.js --bundle --minify --outfile=dist/app.js
node_modules/.bin/esbuild speech.js --bundle --format=esm --alias:onnxruntime-web=onnxruntime-web/wasm --minify --outfile=dist/speech-worker.js
# Serve the editor at / even on hosts that publish the repository root.
sed 's|<meta charset="utf-8">|<meta charset="utf-8"><base href="./dist/">|' dist/index.html > index.html
