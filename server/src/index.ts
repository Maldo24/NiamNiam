import mongoose from 'mongoose';
import { app } from './app.js';
import { MONGODB_URI, PORT } from './config.js';

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 12000 });
    console.log('✓ Conectado a MongoDB');
  } catch (error) {
    console.error('\n✗ No se pudo conectar a MongoDB.');
    console.error(`  URI: ${MONGODB_URI.replace(/\/\/[^@]+@/, '//***@')}`);
    console.error(`  ${error.message}\n`);
    console.error(
      '  Revisa server/.env: pega tu cadena de Atlas y habilita tu IP en Network Access.'
    );
    console.error('  También puedes usar mongod local con:');
    console.error('  MONGODB_URI=mongodb://127.0.0.1:27017/namnam\n');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`✓ API Ñam Ñam en http://localhost:${PORT}/api`);
  });
}

start();

process.on('SIGINT', async () => {
  await mongoose.disconnect();
  process.exit(0);
});
