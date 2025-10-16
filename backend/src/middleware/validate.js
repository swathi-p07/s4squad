const Joi = require('joi');

function validate(schemas) {
  return (req, res, next) => {
    const toValidate = [
      ['params', schemas.params],
      ['query', schemas.query],
      ['body', schemas.body],
    ];

    for (const [segment, schema] of toValidate) {
      if (!schema) continue;
      const { error, value } = schema.validate(req[segment], { abortEarly: false, stripUnknown: true });
      if (error) {
        return res.status(400).json({ message: 'Validation failed', details: error.details.map(d => d.message) });
      }
      req[segment] = value;
    }
    next();
  };
}

module.exports = { validate, Joi };
