import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RequirementStatus } from '../../prisma/client';

export class CreateRequirementDto {
  @ApiProperty({ example: '2026-07-07' })
  @IsDateString()
  requirementDate!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  clientId!: string;

  @ApiProperty({ example: 'Core Python Developer' })
  @IsString()
  @MinLength(1)
  roleSkill!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  jobFamilyId!: string;

  @ApiProperty({ example: 5 })
  @IsInt()
  @Min(1)
  numberOfPositions!: number;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  salesOwnerId!: string;

  @ApiProperty({ example: 'HIGH' })
  @IsString()
  @MinLength(1)
  priorityCode!: string;

  @ApiProperty({
    example: 'BRICKRED',
    description:
      'Code of an active cost center the requirement is hiring for (see GET /cost-centers)',
  })
  @IsString()
  @MinLength(1)
  costCenter!: string;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'One or more TA user IDs assigned to this requirement (shared pool)',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  taOwnerIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'One or more TA Lead user IDs responsible for assigning TAs',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  taLeadIds?: string[];

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'Legacy single TA; normalized into taOwnerIds when taOwnerIds omitted',
  })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined && v !== '')
  @IsUUID()
  taOwnerId?: string | null;

  @ApiProperty({ example: '2026-07-10', description: 'TA Handoff Date is required' })
  @IsDateString()
  taHandoffDate!: string;

  @ApiProperty({
    example: '2026-08-01',
    description: 'Target Closure Date is required',
  })
  @IsDateString()
  targetClosureDate!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  remarks?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  experience?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  jobLocation?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minBudget?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxBudget?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  durationMonths?: number | null;
}

export class UpdateRequirementDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  requirementDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  roleSkill?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  clientId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  jobFamilyId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  numberOfPositions?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  salesOwnerId?: string;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'Replace full TA assignment set (shared pool)',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  taOwnerIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'Replace full TA Lead assignment set',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  taLeadIds?: string[];

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined && v !== '')
  @IsUUID()
  taOwnerId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  priorityCode?: string;

  @ApiPropertyOptional({ example: 'BRICKRED', description: 'Cost center code' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  costCenter?: string;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Required when provided; cannot be cleared to empty/null',
  })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined && v !== '')
  @IsDateString()
  taHandoffDate?: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Required when provided; cannot be cleared to empty/null',
  })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined && v !== '')
  @IsDateString()
  targetClosureDate?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  remarks?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  experience?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  jobLocation?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minBudget?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxBudget?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsInt()
  @Min(1)
  durationMonths?: number | null;
}

export class RequirementStatusDto {
  @ApiProperty({ enum: RequirementStatus })
  @IsEnum(RequirementStatus)
  status!: RequirementStatus;

  @ApiPropertyOptional({
    example: 'Client paused hiring for Q4',
    description: 'Required when status is ON_HOLD or CANCELLED',
  })
  @ValidateIf((o) => o.status === 'ON_HOLD' || o.status === 'CANCELLED')
  @IsString()
  @MinLength(1)
  reason?: string;
}

/** Fields a TA user may update on an assigned requirement. */
export const TA_UPDATE_FIELDS = [
  'taHandoffDate',
  'remarks',
] as const;

/** Fields a TA Lead may update when assigning TAs to a requirement. */
export const TA_LEAD_UPDATE_FIELDS = [
  'taOwnerId',
  'taOwnerIds',
  'taHandoffDate',
  'remarks',
] as const;

export class CreateRequirementNoteDto {
  @ApiProperty({ example: 'Client asked to pause L2 until Monday.' })
  @IsString()
  @MinLength(1)
  body!: string;
}

export class BulkDeleteRequirementsDto {
  @ApiProperty({
    type: [String],
    description: 'Requirement UUIDs or publicIds (REQ-00001)',
    example: ['REQ-00001', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsString({ each: true })
  @MinLength(1, { each: true })
  ids!: string[];
}
