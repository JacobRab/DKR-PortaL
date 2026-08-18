import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../common/decorators";
import type { AuthenticatedUser } from "../common/interfaces/authenticated-user.interface";
import { EquipmentQueryDto } from "./dto/equipment-query.dto";
import { EquipmentService } from "./equipment.service";

@ApiTags("equipment")
@Controller("equipment")
export class EquipmentController {
  constructor(private readonly equipmentService: EquipmentService) {}

  @Get()
  findAll(@Query() query: EquipmentQueryDto, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.equipmentService.findAll(currentUser, query, {
      customerId: query.customerId,
      siteId: query.siteId,
    });
  }

  @Get(":id")
  findOne(@Param("id") id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.equipmentService.findOne(id, currentUser);
  }
}
