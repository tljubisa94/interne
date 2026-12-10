import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { CURRENT_USER_HEADER } from '@ms-ta/shared';

@Injectable()
export class CurrentUserMiddleware implements NestMiddleware {
  constructor(private readonly prisma: PrismaService) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    const userId = req.header(CURRENT_USER_HEADER);
    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { sectorAssignments: true },
      });
      if (user && user.active) {
        req.currentUser = {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          assignments: user.sectorAssignments.map((a) => ({
            companyId: a.companyId,
            sectorId: a.sectorId,
            isBackup: a.isBackup,
          })),
        };
      }
    }
    next();
  }
}
