/* eslint-disable prettier/prettier */
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import {
  ChangeType,
  ScheduleType,
  TransportRequest,
} from 'src/generated/prisma/client';
import { PrismaService } from 'src/prisma.service';
import {
  ArrastreFilter,
  ArrastreList,
  ArrastreResponse,
  ById,
  CreateTransportRequestDto,
  TransportRequestFilter,
  TransportRequestListPrisma,
  UpdateTransportRequestDto,
} from './interface/transport-request.interface';
import {
  toDateOrNull,
  toDateRequired,
  toIsoStringOrEmpty,
  toTimeDate,
} from 'src/common/utils/date.utils';
import { ClientGrpc, RpcException } from '@nestjs/microservices';
import { Prisma } from 'generated/prisma/client';
import { status } from '@grpc/grpc-js';
import { firstValueFrom, Observable } from 'rxjs';
import { FLEET_SERVICE } from 'src/config/service';

interface FleetVehicle {
  id: string;
}

interface VehicleServiceClient {
  findAvailableByDate(data: {
    date: string;
  }): Observable<{ items: FleetVehicle[] }>;
}

@Injectable()
export class TransportRequestService implements OnModuleInit {
  private vehicleClient: VehicleServiceClient;
  constructor(
    private prisma: PrismaService,
    @Inject(FLEET_SERVICE) private fleetClient: ClientGrpc,
  ) {}

  onModuleInit() {
    // Esto conecta con el "service VehicleService" que definiste en el .proto
    this.vehicleClient =
      this.fleetClient.getService<VehicleServiceClient>('VehicleService');
  }

  async create(data: CreateTransportRequestDto): Promise<TransportRequest> {
    const { date, startTime, ...rest } = data;

    const parsedDate = toDateRequired(date, 'date');
    const parsedStartTime = toTimeDate(startTime);

    try {
      return await this.prisma.transportRequest.create({
        data: {
          ...rest,
          date: parsedDate,
          startTime: parsedStartTime,
        },
      });
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error);
    }
  }

  async findAll(
    filter: TransportRequestFilter,
  ): Promise<TransportRequestListPrisma> {
    const { date, groupCode, limit = 10, page = 1, scheduleType } = filter;
    const parsedDate = toDateOrNull(date);

    try {
      const where: Prisma.TransportRequestWhereInput = {
        ...(groupCode && { groupCode }),
        ...(scheduleType && { scheduleType }),
        ...(parsedDate && {
          date: {
            gte: parsedDate,
            lt: new Date(parsedDate.getTime() + 24 * 60 * 60 * 1000),
          },
        }),
      };

      const [transport, total] = await Promise.all([
        this.prisma.transportRequest.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.prisma.transportRequest.count({ where }),
      ]);

      return {
        items: transport,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error);
    }
  }

  async findOne(data: ById): Promise<TransportRequest> {
    try {
      const transportRequest = await this.prisma.transportRequest.findUnique({
        where: { id: data.id },
      });

      if (!transportRequest) {
        throw new RpcException({
          message: `transportRequest with id ${data.id} not found`,
          code: status.NOT_FOUND,
        });
      }
      return transportRequest;
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error);
    }
  }

  async update(dto: UpdateTransportRequestDto): Promise<TransportRequest> {
    const { id, date, startTime, ...rest } = dto;
    const before = await this.findOne({ id });

    const parsedStartTime = startTime ? toTimeDate(startTime) : undefined;

    // Paso 1: comparar "antes" vs "lo que mandaron"
    const changes = this.detectAuditableChanges(before, {
      passengerCount: dto.passengerCount,
      startTime: parsedStartTime,
      scheduleType: dto.scheduleType,
      scheduleDescription: dto.scheduleDescription,
    });

    const updateData = {
      ...rest,
      ...(date && { date: toDateRequired(date, 'date') }),
      ...(startTime && { startTime: parsedStartTime }),
    };

    try {
      // Paso 2: si no hay cambios auditables, update simple
      if (changes.length === 0) {
        return await this.prisma.transportRequest.update({
          where: { id },
          data: updateData,
        });
      }

      // Paso 3: sí hay cambios auditables, transacción con Modification
      const [updated] = await this.prisma.$transaction([
        this.prisma.transportRequest.update({
          where: { id },
          data: updateData,
        }),
        ...changes.map((change) =>
          this.prisma.modification.create({
            data: {
              changeType: change.changeType,
              newValue: change.newValue,
              requestId: id,
            },
          }),
        ),
      ]);

      return updated;
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error, dto.groupCode);
    }
  }

  // ==========================
  // Compara "antes" vs "después" y arma la lista de cambios auditables
  // ==========================
  private detectAuditableChanges(
    before: TransportRequest,
    after: {
      passengerCount?: number;
      startTime?: Date;
      scheduleType?: ScheduleType;
      scheduleDescription?: string;
    },
  ): { changeType: ChangeType; newValue: string }[] {
    const changes: { changeType: ChangeType; newValue: string }[] = [];

    if (
      after.passengerCount !== undefined &&
      after.passengerCount !== before.passengerCount
    ) {
      changes.push({
        changeType: ChangeType.PASSENGER_COUNT,
        newValue: String(after.passengerCount),
      });
    }

    if (
      after.startTime !== undefined &&
      after.startTime.getTime() !== before.startTime.getTime()
    ) {
      changes.push({
        changeType: ChangeType.START_TIME,
        newValue: after.startTime.toISOString(),
      });
    }

    if (
      after.scheduleType !== undefined &&
      after.scheduleType !== before.scheduleType
    ) {
      changes.push({
        changeType: ChangeType.SCHEDULE,
        newValue: after.scheduleType,
      });
    }

    if (
      after.scheduleDescription !== undefined &&
      after.scheduleDescription !== before.scheduleDescription
    ) {
      changes.push({
        changeType: ChangeType.SCHEDULE,
        newValue: after.scheduleDescription,
      });
    }

    return changes;
  }

  async remove(data: ById): Promise<TransportRequest> {
    await this.findOne({ id: data.id });

    try {
      return await this.prisma.transportRequest.delete({
        where: { id: data.id },
      });
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error);
    }
  }

  async getArrastres(filter: ArrastreFilter): Promise<ArrastreList> {
    const parsedDate = toDateRequired(filter.date, 'date');

    const requests = await this.prisma.transportRequest.findMany({
      where: { date: parsedDate },
    });

    const formattedDate = toIsoStringOrEmpty(parsedDate);

    if (requests.length === 0) {
      return { date: formattedDate, items: [] };
    }

    // Se calcula UNA sola vez, fuera del loop (optimización importante:
    // evita llamar a fleet-service una vez POR CADA solicitud)
    const availableVehicleIds = await this.getAvailableVehicleIds(parsedDate);

    const items: ArrastreResponse[] = [];

    for (const req of requests) {
      const previousVehicleId = await this.findPreviousVehicle(
        req.groupCode,
        parsedDate,
      );

      let suggestedVehicleIds = availableVehicleIds;

      if (
        previousVehicleId &&
        availableVehicleIds.includes(previousVehicleId)
      ) {
        // El carro que usó antes sigue libre hoy → lo ponemos primero (preferencia)
        suggestedVehicleIds = [
          previousVehicleId,
          ...availableVehicleIds.filter((id) => id !== previousVehicleId),
        ];
      }

      items.push({
        groupCode: req.groupCode,
        originCountry: req.originCountry,
        passengerCount: req.passengerCount,
        availableVehicleIds: suggestedVehicleIds,
        // date ya no va aquí — vive una sola vez en el nivel superior
      });
    }

    return {
      date: formattedDate,
      items,
    };
  }

  // Helper: carros disponibles ese día (cruza RouteSheet local + fleet-service)
  private async getAvailableVehicleIds(date: Date): Promise<string[]> {
    const occupied = await this.prisma.routeSheet.findMany({
      where: { date },
      select: { vehicleId: true },
    });
    const occupiedIds = new Set(occupied.map((r) => r.vehicleId));

    const availableFromFleet = await firstValueFrom(
      this.vehicleClient.findAvailableByDate({ date: date.toISOString() }),
    );

    return availableFromFleet.items
      .map((v) => v.id)
      .filter((id) => !occupiedIds.has(id));
  }

  // Helper: último carro que usó el grupo, buscando hasta 10 días atrás
  private async findPreviousVehicle(
    groupCode: string,
    currentDate: Date,
  ): Promise<string | null> {
    const tenDaysAgo = new Date(
      currentDate.getTime() - 10 * 24 * 60 * 60 * 1000,
    );

    const previousRequest = await this.prisma.transportRequest.findFirst({
      where: {
        groupCode,
        date: { gte: tenDaysAgo, lt: currentDate },
      },
      orderBy: { date: 'desc' },
      include: { routeSheets: true },
    });

    if (!previousRequest || previousRequest.routeSheets.length === 0) {
      return null;
    }

    return previousRequest.routeSheets[0].vehicleId;
  }

  // async getArrastres(filter: ArrastreFilter): Promise<ArrastreResponse[]> {
  //   const parsedDate = toDateRequired(filter.date, 'date');

  //   const requests = await this.prisma.transportRequest.findMany({
  //     where: { date: parsedDate },
  //   });

  //   if (requests.length === 0) return [];

  //   // Se calcula UNA sola vez, fuera del loop (optimización importante:
  //   // evita llamar a fleet-service una vez POR CADA solicitud)
  //   const availableVehicleIds = await this.getAvailableVehicleIds(parsedDate);

  //   const results: ArrastreResponse[] = [];

  //   for (const req of requests) {
  //     const previousVehicleId = await this.findPreviousVehicle(
  //       req.groupCode,
  //       parsedDate,
  //     );

  //     let suggestedVehicleIds = availableVehicleIds;

  //     if (
  //       previousVehicleId &&
  //       availableVehicleIds.includes(previousVehicleId)
  //     ) {
  //       // El carro que usó antes sigue libre hoy → lo ponemos primero (preferencia)
  //       suggestedVehicleIds = [
  //         previousVehicleId,
  //         ...availableVehicleIds.filter((id) => id !== previousVehicleId),
  //       ];
  //     }

  //     results.push({
  //       date: toIsoStringOrEmpty(req.date),
  //       groupCode: req.groupCode,
  //       originCountry: req.originCountry,
  //       passengerCount: req.passengerCount,
  //       availableVehicleIds: suggestedVehicleIds,
  //     });
  //   }

  //   return results;
  // }

  // // Helper: carros disponibles ese día (cruza RouteSheet local + fleet-service)
  // private async getAvailableVehicleIds(date: Date): Promise<string[]> {
  //   const occupied = await this.prisma.routeSheet.findMany({
  //     where: { date },
  //     select: { vehicleId: true },
  //   });
  //   const occupiedIds = new Set(occupied.map((r) => r.vehicleId));

  //   const availableFromFleet = await firstValueFrom(
  //     this.vehicleClient.findAvailableByDate({ date: date.toISOString() }),
  //   );

  //   return availableFromFleet.items
  //     .map((v) => v.id)
  //     .filter((id) => !occupiedIds.has(id));
  // }

  // // Helper: último carro que usó el grupo, buscando hasta 10 días atrás
  // private async findPreviousVehicle(
  //   groupCode: string,
  //   currentDate: Date,
  // ): Promise<string | null> {
  //   const tenDaysAgo = new Date(
  //     currentDate.getTime() - 10 * 24 * 60 * 60 * 1000,
  //   );

  //   const previousRequest = await this.prisma.transportRequest.findFirst({
  //     where: {
  //       groupCode,
  //       date: { gte: tenDaysAgo, lt: currentDate },
  //     },
  //     orderBy: { date: 'desc' }, // el más reciente primero
  //     include: { routeSheets: true },
  //   });

  //   if (!previousRequest || previousRequest.routeSheets.length === 0) {
  //     return null;
  //   }

  //   return previousRequest.routeSheets[0].vehicleId;
  // }

  private handlePrismaError(error: any, groupCode?: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new RpcException({
          message: `Violación de restricción única en la solicitud de transporte${
            groupCode ? ` (código de grupo: ${groupCode})` : ''
          }`,
          code: status.ALREADY_EXISTS,
        });
      }

      if (error.code === 'P2025') {
        throw new RpcException({
          message: `La solicitud de transporte no existe`,
          code: status.NOT_FOUND,
        });
      }

      if (error.code === 'P2003') {
        throw new RpcException({
          message: `Error de integridad referencial: no se puede completar la operación porque hay registros relacionados (hojas de ruta, modificaciones o transfers)`,
          code: status.FAILED_PRECONDITION,
        });
      }
    }

    throw new RpcException({
      message: 'Error interno del servidor',
      code: status.INTERNAL,
    });
  }
}
