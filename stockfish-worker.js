/* ChessLens local same-origin worker wrapper; Stockfish engine code and WASM are served by jsDelivr. */
self.Module = self.Module || {};
self.Module.locateFile = function(path) {
  return 'https://cdn.jsdelivr.net/npm/stockfish@19.0.2/' + path;
};
importScripts('https://cdn.jsdelivr.net/npm/stockfish@19.0.2/stockfish-19-lite-single.js');
