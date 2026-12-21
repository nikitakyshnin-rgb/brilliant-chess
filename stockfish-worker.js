/* ChessLens Stockfish worker bootstrap. Stockfish.js is GPL-3.0. */
const params = new URL(self.location.href).searchParams;
const cdn = params.get('cdn') === 'unpkg' ? 'https://unpkg.com/stockfish@19.0.2/' : 'https://cdn.jsdelivr.net/npm/stockfish@19.0.2/';
self.Module = self.Module || {};
self.Module.locateFile = function(path) { return cdn + path; };
try {
  importScripts(cdn + 'stockfish-19-lite-single.js');
} catch (error) {
  self.postMessage('ENGINE_LOAD_ERROR:Не удалось загрузить Stockfish с ' + cdn + ' ' + ((error && error.message) || String(error)));
}
