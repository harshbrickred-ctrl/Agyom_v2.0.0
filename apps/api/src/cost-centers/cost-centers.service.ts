import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  CreateCostCenterDto,
  UpdateCostCenterDto,
} from './dto/cost-centers.dto';

const toView = (
  row: {
    id: string;
    code: string;
    name: string;
    isActive: boolean;
    sortOrder: number;
  },
  requirementCount?: number,
) => ({
  id: row.id,
  code: row.code,
  name: row.name,
  isActive: row.isActive,
  sortOrder: row.sortOrder,
  ...(requirementCount === undefined ? {} : { requirementCount }),
});

/** BRICKRED-style code derived from the display name. */
function codeFromName(name: string): string {
  const code = name
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return code || 'COST_CENTER';
}

@Injectable()
export class CostCentersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Active cost centers for dropdowns/filters (any authenticated role). */
  async listActive() {
    const rows = await this.prisma.costCenter.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map((row) => toView(row));
  }

  /** Everything, with usage counts (admin management screen). */
  async listAll() {
    const rows = await this.prisma.costCenter.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { requirements: true } } },
    });
    return rows.map((row) => toView(row, row._count.requirements));
  }

  async create(dto: CreateCostCenterDto, actorId: string) {
    const name = dto.name.trim();
    const nameNormalized = name.toLowerCase();
    const duplicate = await this.prisma.costCenter.findUnique({
      where: { nameNormalized },
    });
    if (duplicate) {
      throw new ConflictException(`Cost center "${duplicate.name}" already exists`);
    }

    const baseCode = codeFromName(name);
    let code = baseCode;
    for (let n = 2; await this.prisma.costCenter.findUnique({ where: { code } }); n++) {
      code = `${baseCode}_${n}`;
    }

    let sortOrder = dto.sortOrder;
    if (sortOrder === undefined) {
      const max = await this.prisma.costCenter.aggregate({
        _max: { sortOrder: true },
      });
      sortOrder = (max._max.sortOrder ?? 0) + 1;
    }

    const created = await this.prisma.costCenter.create({
      data: { code, name, nameNormalized, sortOrder },
    });
    await this.audit.log({
      entityType: 'CostCenter',
      entityId: created.id,
      action: 'CREATE',
      actorUserId: actorId,
      after: created,
    });
    return toView(created, 0);
  }

  async update(id: string, dto: UpdateCostCenterDto, actorId: string) {
    const before = await this.prisma.costCenter.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Cost center not found');

    const data: {
      name?: string;
      nameNormalized?: string;
      isActive?: boolean;
      sortOrder?: number;
    } = {};
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      const nameNormalized = name.toLowerCase();
      if (nameNormalized !== before.nameNormalized) {
        const duplicate = await this.prisma.costCenter.findUnique({
          where: { nameNormalized },
        });
        if (duplicate) {
          throw new ConflictException(
            `Cost center "${duplicate.name}" already exists`,
          );
        }
      }
      data.name = name;
      data.nameNormalized = nameNormalized;
    }
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) data.sortOrder = dto.sortOrder;

    const updated = await this.prisma.costCenter.update({
      where: { id },
      data,
    });
    await this.audit.log({
      entityType: 'CostCenter',
      entityId: id,
      action: 'UPDATE',
      actorUserId: actorId,
      before,
      after: updated,
    });
    const count = await this.prisma.requirement.count({
      where: { costCenterId: id, deletedAt: null },
    });
    return toView(updated, count);
  }

  async remove(id: string, actorId: string) {
    const before = await this.prisma.costCenter.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Cost center not found');

    // Only live requirements block deletion; the FK is ON DELETE SET NULL, so
    // already soft-deleted requirements simply lose the reference.
    const inUse = await this.prisma.requirement.count({
      where: { costCenterId: id, deletedAt: null },
    });
    if (inUse > 0) {
      throw new ConflictException(
        `"${before.name}" is in use by ${inUse} requirement${inUse === 1 ? '' : 's'} and cannot be deleted. Mark it inactive instead.`,
      );
    }

    await this.prisma.costCenter.delete({ where: { id } });
    await this.audit.log({
      entityType: 'CostCenter',
      entityId: id,
      action: 'DELETE',
      actorUserId: actorId,
      before,
    });
    return { ok: true };
  }
}
