/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import {
  ModificationFilter,
  ModificationListPrisma,
} from './interface/modification.interface';
import { PrismaService } from 'src/prisma.service';
import { Modification, Prisma } from 'src/generated/prisma/client';
import { ById, toDateOrNull } from 'src/common';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';

@Injectable()
export class ModificationService {
  constructor(private prisma: PrismaService) {}

  // create(createModificationDto: CreateModificationDto) {
  //   return 'This action adds a new modification';
  // }

  async findAll(filter: ModificationFilter): Promise<ModificationListPrisma> {
    const { page = 1, limit = 10, date, changeType, requestId } = filter;
    const parsedDate = toDateOrNull(date);

    try {
      const where: Prisma.ModificationWhereInput = {
        ...(changeType && { changeType }),
        ...(requestId && { requestId }),
        ...(parsedDate && {
          date: {
            gte: parsedDate,
            lt: new Date(parsedDate.getTime() + 24 * 60 * 60 * 1000),
          },
        }),
      };

      const [items, total] = await Promise.all([
        this.prisma.modification.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { date: 'desc' },
        }),
        this.prisma.modification.count({ where }),
      ]);

      return {
        items,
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

  async findOne(data: ById): Promise<Modification> {
    try {
      const modificationRequest = await this.prisma.modification.findUnique({
        where: { id: data.id },
      });

      if (!modificationRequest) {
        throw new RpcException({
          message: `modificationRequest with id ${data.id} not found`,
          code: status.NOT_FOUND,
        });
      }
      return modificationRequest;
    } catch (error) {
      if (error instanceof RpcException) throw error;
      this.handlePrismaError(error);
    }
  }

  private handlePrismaError(error: any): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        throw new RpcException({
          message: `Modification no encontrada`,
          code: status.NOT_FOUND,
        });
      }
    }

    throw new RpcException({
      message: 'Error interno del servidor',
      code: status.INTERNAL,
    });
  }
}
