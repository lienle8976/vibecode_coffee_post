import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { config } from './config.js';
import { setupApp } from './setup-app.js';
import { setupSwagger } from './swagger.js';

const app = setupApp(await NestFactory.create(AppModule));
setupSwagger(app);
await app.listen(config.port, '0.0.0.0');
console.log(`CoffeePOS API: http://localhost:${config.port}/api/health · Swagger: http://localhost:${config.port}/api/docs`);
