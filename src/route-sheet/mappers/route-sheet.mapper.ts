// src/route-sheet/mappers/route-sheet.mapper.ts
import { RouteSheet } from 'src/generated/prisma/client';
import { RouteSheetResponse } from '../interface/route-sheet.interface';
import {
  toIsoStringOrEmpty,
  toIsoStringOrUndefined,
} from 'src/common/utils/date.utils';

export function toRouteSheetResponse(entity: RouteSheet): RouteSheetResponse {
  return {
    id: entity.id,
    date: toIsoStringOrEmpty(entity.date),
    kmStart: entity.kmStart,
    kmEnd: entity.kmEnd ?? undefined,
    startTime: toIsoStringOrEmpty(entity.startTime),
    endTime: toIsoStringOrUndefined(entity.endTime), // opcional, puede no existir aún
    driverId: entity.driverId,
    vehicleId: entity.vehicleId,
    copilotId: entity.copilotId ?? undefined,
    requestId: entity.requestId,
  };
}
