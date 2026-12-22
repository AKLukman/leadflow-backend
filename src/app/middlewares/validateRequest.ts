import { NextFunction, Request, Response } from 'express';
import { ZodTypeAny } from 'zod';

const validateRequest =
  (schema: ZodTypeAny) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedData = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
        cookies: req.cookies,
      });

      if (validatedData.body !== undefined) {
        req.body = validatedData.body;
      }

      if (validatedData.query !== undefined) {
        req.query = validatedData.query;
      }

      if (validatedData.params !== undefined) {
        req.params = validatedData.params;
      }

      if (validatedData.cookies !== undefined) {
        req.cookies = validatedData.cookies;
      }

      next();
    } catch (error) {
      next(error);
    }
  };

export default validateRequest;
