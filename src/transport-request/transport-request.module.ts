import { Module } from '@nestjs/common';
import { TransportRequestService } from './transport-request.service';
import { TransportRequestController } from './transport-request.controller';
import { PrismaService } from 'src/prisma.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { FLEET_SERVICE } from 'src/config/service';
import { join } from 'path';
import { envs } from 'src/config/envs';

@Module({
  controllers: [TransportRequestController],
  providers: [TransportRequestService, PrismaService],
  imports: [
    ClientsModule.register([
      {
        name: FLEET_SERVICE,
        transport: Transport.GRPC,
        options: {
          package: 'fleetService',
          protoPath: join(__dirname, '..', 'proto', 'fleet-service.proto'),
          url: `${envs.fleetMicroserviceHost}:${envs.fleetMicroservicePort}`,
        },
      },
    ]),
  ],
})
export class TransportRequestModule {}
