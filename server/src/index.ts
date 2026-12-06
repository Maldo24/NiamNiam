import mongoose from 'mongoose';
import { app } from './app.js';
import { scheduleImageCleanup } from './services/imageCleanup.js';
import { CLIENT_ORIGINS, IS_PROD, MONGODB_URI, PORT } from './config.js';

async function start() {
  if (IS_PROD) {
    const missing = ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_ORIGIN'].filter(
      (name) => !process.env[name]
    );
    if (missing.length) {
      console.error(
        `\n✗ Faltan variables de entorno para producción: ${missing.join(', ')}.`
      );
      console.error('  Defínelas en el panel de Render (Environment).\n');
      process.exit(1);
    }
  }

  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 12000 });
    console.log('✓ Conectado a MongoDB');
  } catch (error) {
    console.error('\n✗ No se pudo conectar a MongoDB.');
    console.error(`  URI: ${MONGODB_URI.replace(/\/\/[^@]+@/, '//***@')}`);
    console.error(`  ${error.message}\n`);
    console.error(
      IS_PROD
        ? '  Revisa MONGODB_URI en Render y, en Atlas, permite el acceso desde 0.0.0.0/0 en Network Access.'
        : '  Revisa server/.env: pega tu cadena de Atlas y habilita tu IP en Network Access.'
    );
    if (!IS_PROD) {
      console.error('  También puedes usar mongod local con:');
      console.error('  MONGODB_URI=mongodb://127.0.0.1:27017/namnam\n');
    }
    process.exit(1);
  }

  scheduleImageCleanup();

  const server = app.listen(PORT, () => {
    console.log(`✓ API Ñam Ñam escuchando en el puerto ${PORT} (/api)`);
    console.log(`  Orígenes permitidos: ${CLIENT_ORIGINS.join(', ')}`);
  });

  const shutdown = async () => {
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
