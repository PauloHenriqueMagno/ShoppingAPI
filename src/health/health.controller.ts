import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('health')
  @ApiOperation({ summary: 'Check application status' })
  @ApiOkResponse({
    description: 'Application is running',
    schema: {
      example: {
        status: 'ok',
        timestamp: '2026-12-28T20:00:00.000Z',
        uptime: 12.34,
      },
    },
  })
  getHealth() {
    return this.healthService.getStatus();
  }
}
