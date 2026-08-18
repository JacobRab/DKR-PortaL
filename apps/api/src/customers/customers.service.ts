import { Injectable, NotFoundException } from "@nestjs/common";
import type { Customer } from "@prisma/client";
import type { PaginationQuery } from "@dkr/shared";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/interfaces/authenticated-user.interface";

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(currentUser: AuthenticatedUser, pagination: PaginationQuery) {
    const { page, limit } = pagination;

    // Row-level tenant scoping: a CUSTOMER user may only ever see their own customer record.
    const where = currentUser.type === "CUSTOMER" ? { id: currentUser.customerId ?? "" } : {};

    const [items, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: "asc" },
      }),
      this.prisma.customer.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async findOne(id: string, currentUser: AuthenticatedUser): Promise<Customer> {
    if (currentUser.type === "CUSTOMER" && currentUser.customerId !== id) {
      // A customer user asking for a *different* customer's id: reject before even querying.
      throw new NotFoundException("Customer not found");
    }

    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new NotFoundException("Customer not found");
    }

    return customer;
  }
}
