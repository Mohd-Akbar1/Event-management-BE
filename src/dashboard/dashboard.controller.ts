import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedOrganization } from '../common/decorators/current-organization.decorator';
import { CurrentOrganization } from '../common/decorators/current-organization.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  DashboardService,
  EventStatsResponse,
  OrganizationDashboardStats,
} from './dashboard.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('dashboard/stats')
  async getDashboardStats(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
  ): Promise<OrganizationDashboardStats> {
    return this.dashboardService.getOrganizationDashboard(currentOrg.id);
  }

  @Get('events/:id/stats')
  async getEventStats(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<EventStatsResponse> {
    return this.dashboardService.getEventStats(id, currentOrg.id);
  }
}
