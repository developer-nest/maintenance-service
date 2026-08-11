/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable prettier/prettier */
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { TransportRequestService } from './transport-request.service';
import {
  ArrastreFilter,
  ArrastreList,
  ArrastreResponse,
  ById,
  CreateTransportRequestDto,
  TransportRequestFilter,
  TransportRequestList,
  TransportRequestResponse,
  UpdateTransportRequestDto,
} from './interface/transport-request.interface';
import { toTransportRequestResponse } from './mappers/transport-request.mapper';

@Controller()
export class TransportRequestController {
  constructor(
    private readonly transportRequestService: TransportRequestService,
  ) {}

  @GrpcMethod('TransportRequestService')
  async create(
    createTransportRequestDto: CreateTransportRequestDto,
  ): Promise<TransportRequestResponse> {
    const result = await this.transportRequestService.create(
      createTransportRequestDto,
    );
    return toTransportRequestResponse(result);
  }

  @GrpcMethod('TransportRequestService')
  async findAll(
    transportRequestFilter: TransportRequestFilter,
  ): Promise<TransportRequestList> {
    const result = await this.transportRequestService.findAll(
      transportRequestFilter,
    );

    return {
      ...result,
      items: result.items.map(toTransportRequestResponse),
    };
  }

  @GrpcMethod('TransportRequestService')
  async findOne(id: ById): Promise<TransportRequestResponse> {
    const result = await this.transportRequestService.findOne(id);
    return toTransportRequestResponse(result);
  }

  @GrpcMethod('TransportRequestService')
  async update(
    updateTransportRequestDto: UpdateTransportRequestDto,
  ): Promise<TransportRequestResponse> {
    //const { id, ...data } = updateTransportRequestDto;
    const result = await this.transportRequestService.update(
      updateTransportRequestDto,
    );
    return toTransportRequestResponse(result);
  }

  @GrpcMethod('TransportRequestService')
  async remove(id: ById): Promise<TransportRequestResponse> {
    const result = await this.transportRequestService.remove(id);
    return toTransportRequestResponse(result);
  }

  @GrpcMethod('TransportRequestService')
  async getArrastres(data: ArrastreFilter): Promise<ArrastreList> {
    return this.transportRequestService.getArrastres(data);
  }
}
