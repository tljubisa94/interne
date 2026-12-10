import { api } from './client';
import {
  CompanyDto,
  SectorDto,
  TransactionRequestDto,
  RequestEventDto,
  CreateRequestInput,
  ProposeAmountInput,
  RejectInput,
  DashboardSummaryDto,
  MonthlyReportDto,
  RequestStatus,
} from '@ms-ta/shared';

export interface DevUser {
  id: string;
  name: string;
  email: string;
  role: string;
  assignments: { company: string; sector: string; isBackup: boolean }[];
}

export interface CurrentUserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  assignments: { companyId: string; sectorId: string; isBackup: boolean }[];
}

export const AuthApi = {
  listUsers: () => api.get<DevUser[]>('/auth/users'),
  me: () => api.get<CurrentUserProfile>('/auth/me'),
};

export const CompaniesApi = {
  list: () => api.get<CompanyDto[]>('/companies'),
};

export const SectorsApi = {
  list: () => api.get<SectorDto[]>('/sectors'),
};

export const RequestsApi = {
  list: (params: { direction?: 'incoming' | 'outgoing'; status?: RequestStatus } = {}) => {
    const qs = new URLSearchParams();
    if (params.direction) qs.set('direction', params.direction);
    if (params.status) qs.set('status', params.status);
    const query = qs.toString();
    return api.get<TransactionRequestDto[]>(`/requests${query ? `?${query}` : ''}`);
  },
  get: (id: string) => api.get<TransactionRequestDto>(`/requests/${id}`),
  events: (id: string) => api.get<RequestEventDto[]>(`/requests/${id}/events`),
  create: (input: CreateRequestInput) => api.post<TransactionRequestDto>('/requests', input),
  propose: (id: string, input: ProposeAmountInput) =>
    api.post<TransactionRequestDto>(`/requests/${id}/propose`, input),
  approve: (id: string) => api.post<TransactionRequestDto>(`/requests/${id}/approve`),
  reject: (id: string, input: RejectInput) =>
    api.post<TransactionRequestDto>(`/requests/${id}/reject`, input),
};

export const ReportsApi = {
  dashboardSummary: () => api.get<DashboardSummaryDto>('/reports/dashboard-summary'),
  monthly: (params: { year: number; companyId?: string; sectorId?: string }) => {
    const qs = new URLSearchParams({ year: String(params.year) });
    if (params.companyId) qs.set('companyId', params.companyId);
    if (params.sectorId) qs.set('sectorId', params.sectorId);
    return api.get<MonthlyReportDto>(`/reports/monthly?${qs.toString()}`);
  },
};
