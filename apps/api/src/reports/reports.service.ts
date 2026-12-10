import { Injectable } from '@nestjs/common';
import { Prisma, RequestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUserData } from '../auth/types';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboardSummary(user: CurrentUserData) {
    const pairs = user.assignments.map((a) => ({ companyId: a.companyId, sectorId: a.sectorId }));
    const isAdmin = user.role === 'ADMIN';

    if (!isAdmin && pairs.length === 0) {
      return {
        needsMyProposal: 0,
        needsMyApproval: 0,
        outgoingPending: 0,
        approvedThisMonth: 0,
        approvedThisMonthAmount: '0',
      };
    }

    const providingOr = pairs.map((p) => ({
      providingCompanyId: p.companyId,
      providingSectorId: p.sectorId,
    }));
    const requestingOr = pairs.map((p) => ({
      requestingCompanyId: p.companyId,
      requestingSectorId: p.sectorId,
    }));

    const needsMyProposal = await this.prisma.transactionRequest.count({
      where: {
        status: RequestStatus.SUBMITTED,
        ...(isAdmin ? {} : { OR: providingOr }),
      },
    });
    const needsMyApproval = await this.prisma.transactionRequest.count({
      where: {
        status: RequestStatus.PROPOSED,
        ...(isAdmin ? {} : { OR: requestingOr }),
      },
    });
    const outgoingPending = await this.prisma.transactionRequest.count({
      where: {
        status: { in: [RequestStatus.SUBMITTED, RequestStatus.PROPOSED] },
        ...(isAdmin ? {} : { OR: requestingOr }),
      },
    });

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const txWhere: Prisma.TransactionWhereInput = {
      createdAt: { gte: startOfMonth },
      isLegacyImport: false,
      ...(isAdmin ? {} : { OR: [...providingOr, ...requestingOr] }),
    };
    const approvedThisMonth = await this.prisma.transaction.count({ where: txWhere });
    const sumResult = await this.prisma.transaction.aggregate({
      where: txWhere,
      _sum: { amount: true },
    });

    return {
      needsMyProposal,
      needsMyApproval,
      outgoingPending,
      approvedThisMonth,
      approvedThisMonthAmount: (sumResult._sum.amount ?? new Prisma.Decimal(0)).toString(),
    };
  }

  async monthly(year: number, companyId?: string, sectorId?: string) {
    const where: Prisma.TransactionWhereInput = { year };
    if (companyId) {
      where.OR = [{ providingCompanyId: companyId }, { requestingCompanyId: companyId }];
    }
    if (sectorId) {
      where.AND = [
        { OR: [{ providingSectorId: sectorId }, { requestingSectorId: sectorId }] },
      ];
    }

    const transactions = await this.prisma.transaction.findMany({
      where,
      include: { providingSector: true, requestingSector: true },
    });

    const groups = new Map<
      string,
      { providingSector: any; requestingSector: any; amounts: Prisma.Decimal[] }
    >();

    for (const tx of transactions) {
      const key = `${tx.providingSectorId}|${tx.requestingSectorId}`;
      if (!groups.has(key)) {
        groups.set(key, {
          providingSector: tx.providingSector,
          requestingSector: tx.requestingSector,
          amounts: Array.from({ length: 12 }, () => new Prisma.Decimal(0)),
        });
      }
      const g = groups.get(key)!;
      g.amounts[tx.month - 1] = g.amounts[tx.month - 1].plus(tx.amount);
    }

    const rows = Array.from(groups.values())
      .map((g) => ({
        providingSector: g.providingSector,
        requestingSector: g.requestingSector,
        amounts: g.amounts.map((a) => a.toString()),
        total: g.amounts.reduce((acc, a) => acc.plus(a), new Prisma.Decimal(0)).toString(),
      }))
      .sort((a, b) => a.providingSector.code - b.providingSector.code || a.requestingSector.code - b.requestingSector.code);

    const monthTotals = Array.from({ length: 12 }, (_, i) =>
      Array.from(groups.values())
        .reduce((acc, g) => acc.plus(g.amounts[i]), new Prisma.Decimal(0))
        .toString(),
    );
    const grandTotal = monthTotals
      .reduce((acc, m) => acc.plus(new Prisma.Decimal(m)), new Prisma.Decimal(0))
      .toString();

    return { year, companyId: companyId ?? null, rows, monthTotals, grandTotal };
  }
}
