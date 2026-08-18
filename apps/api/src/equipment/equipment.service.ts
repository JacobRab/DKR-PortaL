import { Injectable, NotFoundException } from "@nestjs/common";
import type { Equipment, Prisma } from "@prisma/client";
import type { PaginationQuery } from "@dkr/shared";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/interfaces/authenticated-user.interface";

export interface EquipmentFilter {
  customerId?: string;
  siteId?: string;
}

@Injectable()
export class EquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(currentUser: AuthenticatedUser, pagination: PaginationQuery, filter: EquipmentFilter) {
    const { page, limit } = pagination;

    const where: Prisma.EquipmentWhereInput = {};
    if (filter.siteId) {
      where.siteId = filter.siteId;
    }

    if (currentUser.type === "CUSTOMER") {
      // Row-level tenant scoping: any customerId filter a customer user supplies is ignored —
      // they can only ever see their own customer's equipment.
      where.customerId = currentUser.customerId ?? "__no_access__";
    } else if (filter.customerId) {
      where.customerId = filter.customerId;
    }

    const [items, total] = await Promise.all([
      this.prisma.equipment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.equipment.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async findOne(id: string, currentUser: AuthenticatedUser): Promise<Equipment> {
    const equipment = await this.prisma.equipment.findUnique({ where: { id } });

    // Defense-in-depth: 404 (not 403) for cross-tenant access, so a customer user can never
    // confirm that another tenant's equipment record even exists.
    if (
      !equipment ||
      (currentUser.type === "CUSTOMER" && equipment.customerId !== currentUser.customerId)
    ) {
      throw new NotFoundException("Equipment not found");
    }

    return equipment;
  }
}
