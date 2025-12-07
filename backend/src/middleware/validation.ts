import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export const validate = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        console.error('❌ Validation error:', {
          path: req.path,
          method: req.method,
          body: req.body,
          errors: error.errors,
        });
        
        const firstError = error.errors[0];
        const message = firstError 
          ? `${firstError.path.join('.')}: ${firstError.message}`
          : 'Validation error';
        
        res.status(400).json({
          error: 'Validation error',
          message,
          details: error.errors,
        });
        return;
      }
      console.error('❌ Validation failed:', error);
      res.status(500).json({ error: 'Validation failed' });
    }
  };
};



