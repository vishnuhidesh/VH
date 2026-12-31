import { AppError } from '../utils/errors.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issues = result.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message
      }));
      return next(new AppError('Validation failed', 400, issues));
    }
    req[source] = result.data;
    return next();
  };
}
