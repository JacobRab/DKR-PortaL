import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../common/decorators";
import { PaginationQueryDto } from "../common/dto/pagination-query.dto";
import type { AuthenticatedUser } from "../common/interfaces/authenticated-user.interface";
import { CustomersService } from "./customers.service";

@ApiTags("customers")
@Controller("customers")
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  findAll(@Query() query: PaginationQueryDto, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.customersService.findAll(currentUser, query);
  }

  @Get(":id")
  findOne(@Param("id") id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.customersService.findOne(id, currentUser);
  }
}
