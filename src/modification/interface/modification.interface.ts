import { ChangeType } from 'src/generated/prisma/enums';
import { Modification } from 'src/generated/prisma/client';

export interface ModificationListPrisma {
  items: Modification[]; // 👈 Date real, tal como sale de Prisma
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ModificationResponse {
  id: string;
  date: string; // 👈 string, como pide el proto (viene de Date)
  changeType: ChangeType;
  newValue: string; // 👈 string
  driverId?: string;
  vehicleId?: string;
  requestId: string;
}

// ==========================
// DTOs de entrada
// ==========================

// export interface CreateModificationDto {
//   //date: string;
//   changeType: ChangeType;
//   newValue: string; // 👈 string
//   driverId?: string;
//   vehicleId?: string;
//   requestId: string;
// }

// export interface UpdateModificationDto {
//   id: string;
//   date?: string;
//   changeType?: ChangeType;
//   newValue?: string; // 👈 string
//   driverId?: string;
//   vehicleId?: string;
//   requestId?: string;
// }

// ==========================
// Filtro
// ==========================

export interface ModificationFilter {
  page?: number;
  limit?: number;
  date?: string;
  changeType?: ChangeType;
  requestId?: string;
}

// ==========================
// Lista (para el Controller, con Response)
// ==========================

export interface ModificationList {
  items: ModificationResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
