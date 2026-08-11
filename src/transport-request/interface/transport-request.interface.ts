// ==========================
// Enums
// ==========================

import { Observable } from 'rxjs';
import { ScheduleType } from 'src/generated/prisma/enums';
import { TransportRequest } from 'src/generated/prisma/client';

// export enum ScheduleType {
//   TRANSFER = 'TRANSFER',
//   VISITA = 'VISITA',
//   CIRCUITO = 'CIRCUITO',
//   EXCURSION = 'EXCURSION',
// }

// ==========================
// Messages
// ==========================

export interface TransportRequestResponse {
  id: string;
  groupCode: string;
  originCountry: string;
  passengerCount: number;
  date: string;
  startTime: string;
  scheduleType: ScheduleType;
  scheduleDescription?: string;
  delayTime?: number;
  kmToTravel?: number;
  pickupLocation?: string;
}

export interface ArrastreFilter {
  date: string;
}

export interface ArrastreResponse {
  groupCode: string;
  originCountry: string;
  passengerCount: number;
  availableVehicleIds: string[];
  // date: eliminado
}

export interface ArrastreList {
  date: string;
  items: ArrastreResponse[];
}

export interface CreateTransportRequestDto {
  groupCode: string;
  originCountry: string;
  passengerCount: number;
  date: string;
  startTime: string;
  scheduleType: ScheduleType;
  scheduleDescription?: string;
  delayTime?: number;
  kmToTravel?: number;
  pickupLocation?: string;
}

export interface UpdateTransportRequestDto {
  id: string;
  groupCode?: string;
  originCountry?: string;
  passengerCount?: number;
  date?: string;
  startTime?: string;
  scheduleType?: ScheduleType;
  scheduleDescription?: string;
  delayTime?: number;
  kmToTravel?: number;
  pickupLocation?: string;
}

export interface TransportRequestFilter {
  page?: number;
  limit?: number;
  date?: string;
  groupCode?: string;
  scheduleType?: ScheduleType;
}

export interface TransportRequestList {
  items: TransportRequestResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
export interface TransportRequestListPrisma {
  items: TransportRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ById {
  id: string;
}
