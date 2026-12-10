import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthGuard } from './auth.guard';
import { CurrentUser } from './current-user.decorator';
import { CurrentUserData } from './types';

@Controller('auth')
export class AuthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('users')
  async listUsers() {
    const users = await this.prisma.user.findMany({
      where: { active: true },
      include: {
        sectorAssignments: { include: { company: true, sector: true } },
      },
      orderBy: { name: 'asc' },
    });
    return users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      assignments: u.sectorAssignments.map((a) => ({
        company: a.company.code,
        sector: a.sector.name,
        isBackup: a.isBackup,
      })),
    }));
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: CurrentUserData) {
    return user;
  }
}
