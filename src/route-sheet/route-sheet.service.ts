/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import {
  CreateRouteSheetDto,
  ReassignRouteSheetDto,
  RouteSheetFilter,
  RouteSheetListPrisma,
  UpdateRouteSheetDto,
} from './interface/route-sheet.interface';
import { Prisma, RouteSheet } from 'src/generated/prisma/client';
import { PrismaService } from 'src/prisma.service';
import { ById, toDateOrNull, toDateRequired, toTimeDate } from 'src/common';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { ChangeType } from 'src/generated/prisma/enums';

@Injectable()
export class RouteSheetService {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateRouteSheetDto): Promise<RouteSheet> {
    const { date, startTime, ...rest } = data;

    const parsedDate = toDateRequired(date, 'date');
    const parsedStartTime = toTimeDate(startTime);

    try {
      return await this.prisma.routeSheet.create({
        data: {
          ...rest,
          date: parsedDate,
          startTime: parsedStartTime,
        },
      });
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error, data.requestId);
    }
  }

  async findAll(filter: RouteSheetFilter): Promise<RouteSheetListPrisma> {
    const {
      date,
      driverId,
      vehicleId,
      requestId,
      limit = 10,
      page = 1,
    } = filter;
    const parsedDate = toDateOrNull(date);

    try {
      const where: Prisma.RouteSheetWhereInput = {
        ...(driverId && { driverId }),
        ...(vehicleId && { vehicleId }),
        ...(requestId && { requestId }),
        ...(parsedDate && {
          date: {
            gte: parsedDate,
            lt: new Date(parsedDate.getTime() + 24 * 60 * 60 * 1000),
          },
        }),
      };

      const [route, total] = await Promise.all([
        this.prisma.routeSheet.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.prisma.routeSheet.count({ where }),
      ]);

      return {
        items: route,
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

  async findOne(data: ById): Promise<RouteSheet> {
    try {
      const route = await this.prisma.routeSheet.findUnique({
        where: { id: data.id },
      });

      if (!route) {
        throw new RpcException({
          message: `route with id ${data.id} not found`,
          code: status.NOT_FOUND,
        });
      }
      return route;
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error);
    }
  }

  async update(updateRouteSheetDto: UpdateRouteSheetDto): Promise<RouteSheet> {
    const { id, date, startTime, endTime, ...rest } = updateRouteSheetDto;
    await this.findOne({ id });

    try {
      return await this.prisma.routeSheet.update({
        where: { id },
        data: {
          ...rest,
          ...(date && { date: toDateRequired(date, 'date') }),
          ...(startTime && { startTime: toTimeDate(startTime) }),
          ...(endTime && { endTime: toTimeDate(endTime) }),
        },
      });
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error);
    }
  }

  async reassign(dto: ReassignRouteSheetDto): Promise<RouteSheet> {
    const { id, driverId, vehicleId } = dto;
    const before = await this.findOne({ id });

    // Paso 1: comparar "antes" vs "lo que mandaron", detectar qué cambió de verdad
    const changes: {
      changeType: ChangeType;
      newValue: string;
      driverId?: string;
      vehicleId?: string;
    }[] = [];

    if (vehicleId !== undefined && vehicleId !== before.vehicleId) {
      changes.push({
        changeType: ChangeType.VEHICLE,
        newValue: vehicleId,
        vehicleId,
      });
    }

    if (driverId !== undefined && driverId !== before.driverId) {
      changes.push({
        changeType: ChangeType.DRIVER,
        newValue: driverId,
        driverId,
      });
    }

    // Paso 2: si no cambió nada real, no hacemos nada (evita registros falsos)
    if (changes.length === 0) {
      return before;
    }

    // Paso 3: transacción — actualizar RouteSheet + crear Modification(es)
    try {
      const [updated] = await this.prisma.$transaction([
        this.prisma.routeSheet.update({
          where: { id },
          data: {
            ...(vehicleId !== undefined && { vehicleId }),
            ...(driverId !== undefined && { driverId }),
          },
        }),
        ...changes.map((change) =>
          this.prisma.modification.create({
            data: {
              changeType: change.changeType,
              newValue: change.newValue,
              requestId: before.requestId, // 👈 tomado de la propia RouteSheet
              vehicleId: change.vehicleId,
              driverId: change.driverId,
            },
          }),
        ),
      ]);

      return updated;
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error, before.requestId);
    }
  }

  async remove(data: ById): Promise<RouteSheet> {
    await this.findOne({ id: data.id });

    try {
      return await this.prisma.routeSheet.delete({
        where: { id: data.id },
      });
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error);
    }
  }
  private handlePrismaError(error: any, requestId?: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new RpcException({
          message: `Violación de restricción única en la hoja de ruta`,
          code: status.ALREADY_EXISTS,
        });
      }

      if (error.code === 'P2025') {
        throw new RpcException({
          message: `La hoja de ruta no existe`,
          code: status.NOT_FOUND,
        });
      }

      if (error.code === 'P2003') {
        throw new RpcException({
          message: `La solicitud de transporte con id ${requestId} no existe`,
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
