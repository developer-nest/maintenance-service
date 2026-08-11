/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable prettier/prettier */
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { ModificationService } from './modification.service';
import {
  ModificationFilter,
  ModificationList,
  ModificationResponse,
} from './interface/modification.interface';
import { toModificationResponse } from './mappers/madification.mappers';
import { ById } from 'src/common';

@Controller()
export class ModificationController {
  constructor(private readonly modificationService: ModificationService) {}

  @GrpcMethod('ModificationService')
  async findAll(
    modificationFilter: ModificationFilter,
  ): Promise<ModificationList> {
    const result = await this.modificationService.findAll(modificationFilter);

    return {
      ...result,
      items: result.items.map(toModificationResponse),
    };
  }

  @GrpcMethod('ModificationService')
  async findOne(data: ById): Promise<ModificationResponse> {
    const result = await this.modificationService.findOne(data);
    return toModificationResponse(result);
  }
}
