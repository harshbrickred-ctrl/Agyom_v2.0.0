import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '../prisma/client';
import { CostCentersService } from './cost-centers.service';
import {
  CreateCostCenterDto,
  ListCostCentersQueryDto,
  UpdateCostCenterDto,
} from './dto/cost-centers.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../auth/decorators/current-user.decorator';
import {
  ApiMutateErrors,
  ApiProtectedErrors,
} from '../common/swagger/api-decorators';
import { OkResponseDto } from '../common/swagger/api-error.dto';

@ApiTags('Cost centers')
@ApiBearerAuth('bearer')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('cost-centers')
export class CostCentersController {
  constructor(private readonly costCenters: CostCentersService) {}

  @Get()
  @ApiOperation({
    operationId: 'listCostCenters',
    summary:
      'List cost centers. Active only by default; admins may pass includeInactive=true to get all with usage counts.',
  })
  @ApiOkResponse({ description: 'Cost centers' })
  @ApiProtectedErrors()
  list(@Query() query: ListCostCentersQueryDto, @CurrentUser() user: AuthUser) {
    if (query.includeInactive) {
      if (user.role !== Role.ADMIN) {
        throw new ForbiddenException(
          'Only admins can list inactive cost centers',
        );
      }
      return this.costCenters.listAll();
    }
    return this.costCenters.listActive();
  }

  @Roles(Role.ADMIN)
  @Post()
  @ApiOperation({
    operationId: 'createCostCenter',
    summary: 'Create cost center (Admin)',
  })
  @ApiCreatedResponse({ description: 'Created cost center' })
  @ApiMutateErrors()
  create(@Body() dto: CreateCostCenterDto, @CurrentUser() user: AuthUser) {
    return this.costCenters.create(dto, user.id);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  @ApiOperation({
    operationId: 'updateCostCenter',
    summary: 'Rename, activate/deactivate or reorder a cost center (Admin)',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ description: 'Updated cost center' })
  @ApiMutateErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCostCenterDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.costCenters.update(id, dto, user.id);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  @ApiOperation({
    operationId: 'deleteCostCenter',
    summary: 'Delete an unused cost center (Admin); 409 when requirements use it',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: OkResponseDto })
  @ApiMutateErrors()
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.costCenters.remove(id, user.id);
  }
}
