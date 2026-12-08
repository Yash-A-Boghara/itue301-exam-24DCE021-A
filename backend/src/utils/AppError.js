// Error with an HTTP status code, handled by the global error handler
class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

module.exports = AppError;
