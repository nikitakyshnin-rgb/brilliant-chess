/* ChessLens Stockfish worker bootstrap. Stockfish.js is GPL-3.0. */
const params = new URL(self.location.href).searchParams;
const requested = params.get('cdn') || 'jsdelivr';
const sources = {
  jsdelivr: {
    base: 'https://cdn.jsdelivr.net/npm/stockfish@19.0.2/',
    script: 'https://cdn.jsdelivr.net/npm/stockfish@19.0.2/stockfish-19-lite-single.js'
  },
  unpkg: {
    base: 'https://unpkg.com/stockfish@19.0.2/',
    script: 'https://unpkg.com/stockfish@19.0.2/stockfish-19-lite-single.js'
  },
  github: {
    base: 'https://github.com/nmrugg/stockfish.js/releases/download/v19.0.2/',
    script: 'https://github.com/nmrugg/stockfish.js/releases/download/v19.0.2/stockfish-19-lite-single.js'
  }
};
const source = sources[requested] || sources.jsdelivr;
self.Module = self.Module || {};
self.Module.locateFile = function(path) { return source.base + path; };
try {
  importScripts(source.script);
} catch (error) {
  self.postMessage('ENGINE_LOAD_ERROR:Не удалось загрузить Stockfish из источника ' + requested + '. ' + ((error && error.message) || String(error)));
}
