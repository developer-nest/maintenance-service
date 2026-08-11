/* eslint-disable prettier/prettier */
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { RouteSheetService } from './route-sheet.service';
import {
  CreateRouteSheetDto,
  ReassignRouteSheetDto,
  RouteSheetFilter,
  RouteSheetList,
  RouteSheetResponse,
  UpdateRouteSheetDto,
} from './interface/route-sheet.interface';
import { toRouteSheetResponse } from './mappers/route-sheet.mapper';
import { ById } from 'src/common';

@Controller()
export class RouteSheetController {
  constructor(private readonly routeSheetService: RouteSheetService) {}

  @GrpcMethod('RouteSheetService')
  async create(
    createRouteSheetDto: CreateRouteSheetDto,
  ): Promise<RouteSheetResponse> {
    const result = await this.routeSheetService.create(createRouteSheetDto);
    return toRouteSheetResponse(result);
  }

  @GrpcMethod('RouteSheetService')
  async findAll(routeSheetFilter: RouteSheetFilter): Promise<RouteSheetList> {
    const result = await this.routeSheetService.findAll(routeSheetFilter);

    return {
      ...result,
      items: result.items.map(toRouteSheetResponse),
    };
  }

  @GrpcMethod('RouteSheetService')
  async findOne(id: ById): Promise<RouteSheetResponse> {
    const result = await this.routeSheetService.findOne(id);
    return toRouteSheetResponse(result);
  }

  @GrpcMethod('RouteSheetService')
  async update(
    updateRouteSheetDto: UpdateRouteSheetDto,
  ): Promise<RouteSheetResponse> {
    const result = await this.routeSheetService.update(updateRouteSheetDto);
    return toRouteSheetResponse(result);
  }

  @GrpcMethod('RouteSheetService')
  async reassign(
    reassignRouteSheetDto: ReassignRouteSheetDto,
  ): Promise<RouteSheetResponse> {
    const result = await this.routeSheetService.reassign(reassignRouteSheetDto);
    return toRouteSheetResponse(result);
  }

  @GrpcMethod('RouteSheetService')
  async remove(id: ById): Promise<RouteSheetResponse> {
    const result = await this.routeSheetService.remove(id);
    return toRouteSheetResponse(result);
  }
}
