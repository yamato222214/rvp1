// HTTP Request Logger Middleware
export function requestLogger(req, res, next) {
  const start = Date.now();
  const timestamp = new Date().toISOString();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusColor = res.statusCode >= 400 ? '❌' : '✓';
    console.log(`[${timestamp}] ${statusColor} ${req.method} ${req.path} ${res.statusCode} (${duration}ms)`);
  });

  next();
}
