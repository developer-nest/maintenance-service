// src/route-sheet/mappers/route-sheet.mapper.ts

import { toIsoStringOrEmpty } from 'src/common/utils/date.utils';
import { Modification } from 'src/generated/prisma/client';
import { ModificationResponse } from '../interface/modification.interface';

export function toModificationResponse(
  entity: Modification,
): ModificationResponse {
  return {
    id: entity.id,
    date: toIsoStringOrEmpty(entity.date),
    changeType: entity.changeType,
    newValue: entity.newValue,
    driverId: entity.driverId ?? undefined,
    vehicleId: entity.vehicleId ?? undefined,
    requestId: entity.requestId,
  };
}
