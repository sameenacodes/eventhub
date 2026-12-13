const AppError = require('../utils/AppError');

// Replaces req[source] with the parsed value, which also drops unknown fields.
const validate =
  (schema, source = 'body') =>
  (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new AppError(400, details[0].message, details));
    }
    Object.defineProperty(req, source, { value: result.data, writable: true, configurable: true });
    return next();
  };

module.exports = validate;
