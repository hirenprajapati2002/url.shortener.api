import Joi from 'joi';

export const createLinkValidator = Joi.object({
  original_url: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .required()
    .messages({
      'string.uri': 'Original URL must be a valid HTTP or HTTPS URL',
      'any.required': 'Original URL is required',
    }),
});

