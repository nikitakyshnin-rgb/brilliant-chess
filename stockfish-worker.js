/* ChessLens local worker bootstrap. Stockfish.js is GPL-3.0; single-threaded build works on static hosting. */
const cdns = [
  'https://cdn.jsdelivr.net/npm/stockfish@19.0.2/',
  'https://unpkg.com/stockfish@19.0.2/'
];
let loaded = false;
let lastError = '';
for (const base of cdns) {
  try {
    self.Module = self.Module || {};
    self.Module.locateFile = function(path) { return base + path; };
    importScripts(base + 'stockfish-19-lite-single.js');
    loaded = true;
    break;
  } catch (error) {
    lastError = (error && error.message) ? error.message : String(error);
  }
}
if (!loaded) {
  self.postMessage('ENGINE_LOAD_ERROR:Не удалось загрузить Stockfish с резервных CDN. ' + lastError);
}
