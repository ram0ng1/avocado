const fs = require('fs');
const path = require('path');

// O registro automático de exports do flarum-webpack-config 3.0.3 lê o nome
// do export com /[A-Za-z_]*/ e corta no primeiro dígito: `is24HourClock` vira
// `is`, o módulo quebra com "is is not defined" e o tema inteiro não carrega
// (aconteceu na 2.2.16). O patch em patches/ corrige a regex, mas só entra
// pelo postinstall (patch-package). Um `npm ci --ignore-scripts` ou um
// node_modules antigo compilam sem ele e sem nenhum aviso, então a build para
// aqui quando o patch não está aplicado.
const autoExportLoader = path.join(__dirname, 'node_modules', 'flarum-webpack-config', 'src', 'autoExportLoader.cjs');

if (!fs.readFileSync(autoExportLoader, 'utf8').includes('[A-Za-z_$][A-Za-z0-9_$]*')) {
  throw new Error(
    'O patch do flarum-webpack-config (js/patches) não está aplicado: exports com dígito no nome sairiam quebrados no js/dist. ' +
      'Rode `npx patch-package` em js/ (ou `npm ci` sem --ignore-scripts) e compile de novo.'
  );
}

const config = require('flarum-webpack-config')();

// Use named module IDs to avoid numeric ID collisions with other Flarum extensions.
// Numeric IDs (webpack default) can clash with IDs registered by flarum/tags or
// other extensions in the shared webpackChunkmodule_exports global, causing
// "s[t] is not a function" errors when async chunks are loaded.
config.optimization = config.optimization || {};
config.optimization.moduleIds = 'named';
config.optimization.chunkIds = 'named';

module.exports = config;
