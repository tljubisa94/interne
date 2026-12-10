import { Role } from '@prisma/client';

export interface CurrentUserAssignment {
  companyId: string;
  sectorId: string;
  isBackup: boolean;
}

export interface CurrentUserData {
  id: string;
  name: string;
  email: string;
  role: Role;
  assignments: CurrentUserAssignment[];
}

declare module 'express' {
  interface Request {
    currentUser?: CurrentUserData;
  }
}
