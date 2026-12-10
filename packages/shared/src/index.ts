export enum Role {
  ADMIN = 'ADMIN',
  SECTOR_USER = 'SECTOR_USER',
  VIEWER = 'VIEWER',
}

export enum RequestStatus {
  SUBMITTED = 'SUBMITTED',
  PROPOSED = 'PROPOSED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export enum RequestEventType {
  CREATED = 'CREATED',
  PROPOSED = 'PROPOSED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMMENT = 'COMMENT',
}

export interface CompanyDto {
  id: string;
  code: string;
  name: string;
}

export interface SectorDto {
  id: string;
  code: number;
  name: string;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface SectorAssignmentDto {
  id: string;
  companyId: string;
  sectorId: string;
  userId: string;
  isBackup: boolean;
}

export interface RequestEventDto {
  id: string;
  requestId: string;
  type: RequestEventType;
  actorId: string;
  actorName: string;
  note: string | null;
  createdAt: string;
}

export interface TransactionRequestDto {
  id: string;
  requestNumber: number;
  requestingCompanyId: string;
  requestingSectorId: string;
  providingCompanyId: string;
  providingSectorId: string;
  requestingCompany: CompanyDto;
  requestingSector: SectorDto;
  providingCompany: CompanyDto;
  providingSector: SectorDto;
  year: number;
  month: number;
  description: string;
  status: RequestStatus;
  proposedAmount: string | null;
  currency: string;
  createdById: string;
  createdByName: string;
  proposedById: string | null;
  decidedById: string | null;
  decisionNote: string | null;
  createdAt: string;
  proposedAt: string | null;
  decidedAt: string | null;
}

export interface CreateRequestInput {
  providingCompanyId: string;
  providingSectorId: string;
  requestingCompanyId: string;
  requestingSectorId: string;
  year: number;
  month: number;
  description: string;
}

export interface ProposeAmountInput {
  amount: number;
}

export interface RejectInput {
  note?: string;
}

export interface DashboardSummaryDto {
  needsMyProposal: number;
  needsMyApproval: number;
  outgoingPending: number;
  approvedThisMonth: number;
  approvedThisMonthAmount: string;
}

export interface MonthlyReportRowDto {
  providingSector: SectorDto;
  requestingSector: SectorDto;
  amounts: string[]; // length 12, index 0 = January
  total: string;
}

export interface MonthlyReportDto {
  year: number;
  companyId: string | null;
  rows: MonthlyReportRowDto[];
  monthTotals: string[];
  grandTotal: string;
}

export const MONTH_NAMES = [
  'Januar', 'Februar', 'Mart', 'April', 'Maj', 'Jun',
  'Jul', 'Avgust', 'Septembar', 'Oktobar', 'Novembar', 'Decembar',
];

export const CURRENT_USER_HEADER = 'x-user-id';
