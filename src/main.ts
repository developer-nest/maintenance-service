/* eslint-disable prettier/prettier */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
//import { envs } from './config/envs';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

import { join } from 'path';
import { envs } from './config/envs';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      logger: ['error', 'warn', 'log', 'debug', 'verbose'],
      transport: Transport.GRPC,
      options: {
        package: 'transport_service',
        protoPath: join(__dirname, 'proto/transport-service.proto'),
        url: `${envs.maintenanceMicroserviceHost}:${envs.port}`,
        loader: {
          keepCase: true,
          longs: String,
          enums: String,
          defaults: true, // rellena con default solo si el campo NO es optional
          oneofs: true, // necesario para que optional funcione bien (usa oneof internamente)
        },
      },
    },
  );

  await app.listen();
}
bootstrap();
