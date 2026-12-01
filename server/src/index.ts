import 'dotenv/config';
import app from './app';

const PORT = Number(process.env.PORT ?? 4000);

app.listen(PORT, () => {
  console.log(`\n🥐  Golden Crust API  — http://localhost:${PORT}`);
  console.log(`    Health: http://localhost:${PORT}/health`);
  console.log(`    ENV: ${process.env.NODE_ENV ?? 'development'}\n`);
});
