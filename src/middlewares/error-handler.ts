import { Request, Response, NextFunction } from 'express';
import { CustomError } from '../../../common/src/errors/custom-error.js';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (err instanceof CustomError) {
    return res.status(err.statusCode).send({ errors: err.serializeErrors() });
  }

  res.status(400).send({
    errors: [
      {
        message: 'Something went wrong',
      },
    ],
  });
}
