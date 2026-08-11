import { TransportRequest } from 'src/generated/prisma/client';
import { TransportRequestResponse } from '../interface/transport-request.interface';
import { toIsoStringOrEmpty } from 'src/common/utils/date.utils';

export function toTransportRequestResponse(
  entity: TransportRequest,
): TransportRequestResponse {
  return {
    id: entity.id,
    groupCode: entity.groupCode,
    originCountry: entity.originCountry,
    passengerCount: entity.passengerCount,
    date: toIsoStringOrEmpty(entity.date),
    startTime: toIsoStringOrEmpty(entity.startTime),
    scheduleType: entity.scheduleType,
    scheduleDescription: entity.scheduleDescription ?? undefined,
    delayTime: entity.delayTime ?? undefined,
    kmToTravel: entity.kmToTravel ?? undefined,
    pickupLocation: entity.pickupLocation ?? undefined,
  };
}
