/**
 * Proxy del servidor de desarrollo: /api -> backend en http://localhost:8080.
 * El navegador solo habla con ng serve (mismo origen), así que no intervienen las reglas CORS.
 */
const BACKEND = 'http://localhost:8080';

export default {
  '/api': {
    target: BACKEND,
    secure: false,
    changeOrigin: true,
    configure: (proxy) => {
      // Sin cabecera Origin el backend trata la llamada como una petición directa.
      proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'));

      // Si el backend no responde, devolver el error con el formato de la API para que la app lo muestre.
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
