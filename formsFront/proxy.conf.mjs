const BACKEND = 'http://localhost:8080';

export default {
  '/api': {
    target: BACKEND,
    secure: false,
    changeOrigin: true,
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'));

      proxy.on('error', (err, req, res) => {
        const codigo = err?.code ?? err?.message ?? 'desconocido';
        console.error(`[proxy] ${req.method} ${req.url} -> ${BACKEND}: ${codigo}`);
        if (!res || res.headersSent || typeof res.writeHead !== 'function') return;
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(
          JSON.stringify({
            fechaHora: new Date().toISOString(),
            estado: 502,
            error: 'Bad Gateway',
            mensaje: `No se pudo contactar con la API en ${BACKEND} (${codigo}). Verifica que el backend esté levantado.`,
          }),
        );
      });
    },
  },
};
