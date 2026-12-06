import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { CLIENT_ORIGINS, RUBROS, ZONAS, CATEGORIAS, ALERGENOS, MOTIVOS } from './config.js';
import authRoutes from './routes/auth.js';
import businessRoutes from './routes/businesses.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import { tidyBody } from './middleware/tidy.js';
import imageRoutes from './routes/images.js';
import { securityHeaders } from './middleware/security.js';

export const app = express();
// Render pone un proxy delante: así req.ip es la IP real (para el límite de intentos).
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(securityHeaders);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || CLIENT_ORIGINS.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
        return callback(null, true);
      }
      // Sin cabeceras CORS: el navegador bloquea la respuesta para ese origen.
      return callback(null, false);
    },
  })
);
// 2 MB: alcanza para una foto ya achicada en base64.
app.use(express.json({ limit: '2mb' }));
app.use(tidyBody);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

app.get('/api/config', (_req, res) => {
  res.json({
    rubros: RUBROS,
    zonas: ZONAS,
    categorias: CATEGORIAS,
    alergenos: ALERGENOS,
    motivos: MOTIVOS,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/businesses', businessRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/images', imageRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || (err.name === 'ValidationError' ? 400 : 500);
  const message =
    status === 500
      ? 'Ocurrió un error inesperado. Intenta de nuevo.'
      : err.message;
  res.status(status).json({ error: message });
});
