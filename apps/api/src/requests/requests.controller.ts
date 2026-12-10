import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { RequestStatus } from '@prisma/client';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { CurrentUserData } from '../auth/types';
import { RequestsService } from './requests.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { ProposeDto } from './dto/propose.dto';
import { RejectDto } from './dto/reject.dto';

@Controller('requests')
@UseGuards(AuthGuard)
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  create(@CurrentUser() user: CurrentUserData, @Body() dto: CreateRequestDto) {
    return this.requestsService.create(user, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: CurrentUserData,
    @Query('direction') direction?: 'incoming' | 'outgoing',
    @Query('status') status?: RequestStatus,
  ) {
    return this.requestsService.findAll(user, direction, status);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.requestsService.findOne(id);
  }

  @Get(':id/events')
  events(@Param('id') id: string) {
    return this.requestsService.events(id);
  }

  @Post(':id/propose')
  propose(@CurrentUser() user: CurrentUserData, @Param('id') id: string, @Body() dto: ProposeDto) {
    return this.requestsService.propose(user, id, dto);
  }

  @Post(':id/approve')
  approve(@CurrentUser() user: CurrentUserData, @Param('id') id: string) {
    return this.requestsService.approve(user, id);
  }

  @Post(':id/reject')
  reject(@CurrentUser() user: CurrentUserData, @Param('id') id: string, @Body() dto: RejectDto) {
    return this.requestsService.reject(user, id, dto);
  }
}
