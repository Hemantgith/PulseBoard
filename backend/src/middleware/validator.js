import { BadRequestError } from '../utils/errors.js';

export const validate = (schema) => (req, res, next) => {
  try {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
      return next(new BadRequestError(`Validation error: ${issues.join(', ')}`, result.error.format()));
    }
    req.validatedBody = result.data;
    next();
  } catch (err) {
    next(err);
  }
};
