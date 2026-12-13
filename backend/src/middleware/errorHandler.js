const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, 'Resource not found'));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  if (error instanceof AppError) {
    return res.status(error.status).json({ message: error.message, errors: error.details });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }
  console.error(error);
  return res.status(500).json({ message: 'Something went wrong' });
}

module.exports = { notFound, errorHandler };
