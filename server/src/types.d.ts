import 'express';

declare global {
  namespace Express {
    interface Request {
      // Documento de Mongoose del usuario autenticado.
      user?: any;
    }
  }
}

export {};
