import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { CurrentUserData } from '../auth/types';
import { ReportsService } from './reports.service';

@Controller('reports')
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard-summary')
  dashboardSummary(@CurrentUser() user: CurrentUserData) {
    return this.reportsService.dashboardSummary(user);
  }

  @Get('monthly')
  monthly(
    @Query('year') year: string,
    @Query('companyId') companyId?: string,
    @Query('sectorId') sectorId?: string,
  ) {
    const y = year ? Number(year) : new Date().getFullYear();
    return this.reportsService.monthly(y, companyId, sectorId);
  }
}
