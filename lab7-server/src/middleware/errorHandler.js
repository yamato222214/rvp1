// Centralized Error Handling Middleware
export function errorHandler(err, req, res, next) {
  console.error('[Error Occurred]:', err.message);

  const status = err.status || 500;
  res.status(status).json({
    success: false,
    status,
    error: {
      message: status >= 500 ? 'Внутренняя ошибка сервера' : err.message
    },
    timestamp: new Date().toISOString(),
    path: req.originalUrl
  });
}

// 404 Not Found Middleware
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    status: 404,
    error: {
      message: `Маршрут ${req.method} ${req.originalUrl} не найден в API GameDeal`
    }
  });
}
