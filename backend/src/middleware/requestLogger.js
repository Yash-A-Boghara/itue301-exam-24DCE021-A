// Logs: METHOD PATH STATUS TIME ms
const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`[${req.method}] [${req.originalUrl.split('?')[0]}] [${res.statusCode}] [${ms}ms]`);
  });
  next();
};

module.exports = requestLogger;
