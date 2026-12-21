/* ChessLens local Stockfish worker. Stockfish.js 19 is GPL-3.0. */
self.Module = self.Module || {};
self.Module.locateFile = function(path) {
  return new URL('./stockfish-19-lite.wasm', self.location.href).href;
};
try {
  importScripts('./stockfish-19-lite-single.js');
} catch (error) {
  self.postMessage('ENGINE_LOAD_ERROR:Не удалось загрузить локальный файл stockfish-19-lite-single.js. ' + ((error && error.message) || String(error)));
}
