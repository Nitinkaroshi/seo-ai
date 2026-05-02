'use strict';

// Joi-backed validation middleware factory. Validates one of: body, query, params.
function validate(schema, source = 'body') {
  return (req, _res, next) => {
    if (!schema) return next();
    const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: true });
    if (error) {
      const err = new Error('Validation failed');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      err.details = error.details.map((d) => ({ path: d.path.join('.'), message: d.message }));
      return next(err);
    }
    req[source] = value;
    return next();
  };
}

module.exports = validate;
