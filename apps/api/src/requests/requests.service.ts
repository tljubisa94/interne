import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RequestStatus, RequestEventType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUserData } from '../auth/types';
import { CreateRequestDto } from './dto/create-request.dto';
import { ProposeDto } from './dto/propose.dto';
import { RejectDto } from './dto/reject.dto';

const requestInclude = {
  requestingCompany: true,
  requestingSector: true,
  providingCompany: true,
  providingSector: true,
  createdBy: true,
} satisfies Prisma.TransactionRequestInclude;

type RequestWithRelations = Prisma.TransactionRequestGetPayload<{ include: typeof requestInclude }>;

function canAct(user: CurrentUserData, companyId: string, sectorId: string): boolean {
  if (user.role === 'ADMIN') return true;
  return user.assignments.some((a) => a.companyId === companyId && a.sectorId === sectorId);
}

function toDto(r: RequestWithRelations) {
  return {
    id: r.id,
    requestNumber: r.requestNumber,
    requestingCompanyId: r.requestingCompanyId,
    requestingSectorId: r.requestingSectorId,
    providingCompanyId: r.providingCompanyId,
    providingSectorId: r.providingSectorId,
    requestingCompany: r.requestingCompany,
    requestingSector: r.requestingSector,
    providingCompany: r.providingCompany,
    providingSector: r.providingSector,
    year: r.year,
    month: r.month,
    description: r.description,
    status: r.status,
    proposedAmount: r.proposedAmount ? r.proposedAmount.toString() : null,
    currency: r.currency,
    createdById: r.createdById,
    createdByName: r.createdBy.name,
    proposedById: r.proposedById,
    decidedById: r.decidedById,
    decisionNote: r.decisionNote,
    createdAt: r.createdAt.toISOString(),
    proposedAt: r.proposedAt ? r.proposedAt.toISOString() : null,
    decidedAt: r.decidedAt ? r.decidedAt.toISOString() : null,
  };
}

@Injectable()
export class RequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: CurrentUserData, dto: CreateRequestDto) {
    if (
      dto.requestingCompanyId === dto.providingCompanyId &&
      dto.requestingSectorId === dto.providingSectorId
    ) {
      throw new BadRequestException('A sector cannot request a service from itself');
    }
    if (!canAct(user, dto.requestingCompanyId, dto.requestingSectorId)) {
      throw new ForbiddenException('You are not assigned to the requesting sector');
    }

    const [providingCompany, providingSector, requestingCompany, requestingSector] =
      await Promise.all([
        this.prisma.company.findUnique({ where: { id: dto.providingCompanyId } }),
        this.prisma.sector.findUnique({ where: { id: dto.providingSectorId } }),
        this.prisma.company.findUnique({ where: { id: dto.requestingCompanyId } }),
        this.prisma.sector.findUnique({ where: { id: dto.requestingSectorId } }),
      ]);
    if (!providingCompany || !providingSector || !requestingCompany || !requestingSector) {
      throw new BadRequestException('Unknown company or sector');
    }

    const created = await this.prisma.transactionRequest.create({
      data: {
        requestingCompanyId: dto.requestingCompanyId,
        requestingSectorId: dto.requestingSectorId,
        providingCompanyId: dto.providingCompanyId,
        providingSectorId: dto.providingSectorId,
        year: dto.year,
        month: dto.month,
        description: dto.description,
        createdById: user.id,
        events: {
          create: { type: RequestEventType.CREATED, actorId: user.id },
        },
      },
      include: requestInclude,
    });
    return toDto(created);
  }

  async findAll(user: CurrentUserData, direction?: 'incoming' | 'outgoing', status?: RequestStatus) {
    const where: Prisma.TransactionRequestWhereInput = {};
    if (status) where.status = status;

    if (user.role !== 'ADMIN') {
      const pairs = user.assignments.map((a) => ({ companyId: a.companyId, sectorId: a.sectorId }));
      if (pairs.length === 0) return [];

      const requestingOr = pairs.map((p) => ({
        requestingCompanyId: p.companyId,
        requestingSectorId: p.sectorId,
      }));
      const providingOr = pairs.map((p) => ({
        providingCompanyId: p.companyId,
        providingSectorId: p.sectorId,
      }));

      if (direction === 'outgoing') where.OR = requestingOr;
      else if (direction === 'incoming') where.OR = providingOr;
      else where.OR = [...requestingOr, ...providingOr];
    }

    const rows = await this.prisma.transactionRequest.findMany({
      where,
      include: requestInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toDto);
  }

  async findOne(id: string) {
    const r = await this.prisma.transactionRequest.findUnique({
      where: { id },
      include: requestInclude,
    });
    if (!r) throw new NotFoundException('Request not found');
    return toDto(r);
  }

  async events(id: string) {
    const events = await this.prisma.requestEvent.findMany({
      where: { requestId: id },
      include: { actor: true },
      orderBy: { createdAt: 'asc' },
    });
    return events.map((e) => ({
      id: e.id,
      requestId: e.requestId,
      type: e.type,
      actorId: e.actorId,
      actorName: e.actor.name,
      note: e.note,
      createdAt: e.createdAt.toISOString(),
    }));
  }

  async propose(user: CurrentUserData, id: string, dto: ProposeDto) {
    const r = await this.prisma.transactionRequest.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Request not found');
    if (r.status !== RequestStatus.SUBMITTED) {
      throw new BadRequestException('Only submitted requests can receive a price proposal');
    }
    if (!canAct(user, r.providingCompanyId, r.providingSectorId)) {
      throw new ForbiddenException('You are not assigned to the providing sector');
    }

    const updated = await this.prisma.transactionRequest.update({
      where: { id },
      data: {
        status: RequestStatus.PROPOSED,
        proposedAmount: dto.amount,
        proposedById: user.id,
        proposedAt: new Date(),
        events: {
          create: {
            type: RequestEventType.PROPOSED,
            actorId: user.id,
            note: `Proposed amount: ${dto.amount} EUR`,
          },
        },
      },
      include: requestInclude,
    });
    return toDto(updated);
  }

  async approve(user: CurrentUserData, id: string) {
    const r = await this.prisma.transactionRequest.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Request not found');
    if (r.status !== RequestStatus.PROPOSED) {
      throw new BadRequestException('Only proposed requests can be approved');
    }
    if (!canAct(user, r.requestingCompanyId, r.requestingSectorId)) {
      throw new ForbiddenException('You are not assigned to the requesting sector');
    }
    if (r.proposedAmount === null) {
      throw new BadRequestException('Request has no proposed amount');
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.transactionRequest.update({
        where: { id },
        data: {
          status: RequestStatus.APPROVED,
          decidedById: user.id,
          decidedAt: new Date(),
          events: { create: { type: RequestEventType.APPROVED, actorId: user.id } },
        },
        include: requestInclude,
      }),
      this.prisma.transaction.create({
        data: {
          sourceRequestId: id,
          providingCompanyId: r.providingCompanyId,
          providingSectorId: r.providingSectorId,
          requestingCompanyId: r.requestingCompanyId,
          requestingSectorId: r.requestingSectorId,
          year: r.year,
          month: r.month,
          amount: r.proposedAmount,
          currency: r.currency,
        },
      }),
    ]);
    return toDto(updated);
  }

  async reject(user: CurrentUserData, id: string, dto: RejectDto) {
    const r = await this.prisma.transactionRequest.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Request not found');

    let nextStatus: RequestStatus;
    let eventType: RequestEventType;

    if (r.status === RequestStatus.SUBMITTED) {
      if (canAct(user, r.providingCompanyId, r.providingSectorId)) {
        nextStatus = RequestStatus.REJECTED;
        eventType = RequestEventType.REJECTED;
      } else if (canAct(user, r.requestingCompanyId, r.requestingSectorId)) {
        nextStatus = RequestStatus.CANCELLED;
        eventType = RequestEventType.CANCELLED;
      } else {
        throw new ForbiddenException('You are not assigned to either sector on this request');
      }
    } else if (r.status === RequestStatus.PROPOSED) {
      if (!canAct(user, r.requestingCompanyId, r.requestingSectorId)) {
        throw new ForbiddenException('You are not assigned to the requesting sector');
      }
      nextStatus = RequestStatus.REJECTED;
      eventType = RequestEventType.REJECTED;
    } else {
      throw new BadRequestException(`Cannot reject a request in status ${r.status}`);
    }

    const updated = await this.prisma.transactionRequest.update({
      where: { id },
      data: {
        status: nextStatus,
        decidedById: user.id,
        decidedAt: new Date(),
        decisionNote: dto.note ?? null,
        events: { create: { type: eventType, actorId: user.id, note: dto.note } },
      },
      include: requestInclude,
    });
    return toDto(updated);
  }
}
