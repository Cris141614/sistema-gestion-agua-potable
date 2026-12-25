import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { type AuthUser, CurrentUser } from "../auth/current-user.decorator.js";
import {
  type CreateHousehold,
  createHouseholdSchema,
  numberSchema,
  type UpdateHousehold,
  updateHouseholdSchema,
} from "./households.schemas.js";
import { HouseholdsService } from "./households.service.js";

@Controller("households")
export class HouseholdsController {
  constructor(private readonly households: HouseholdsService) {}

  @Get()
  list() {
    return this.households.list();
  }

  @Get(":number")
  find(@Param("number", { schema: numberSchema }) number: number) {
    return this.households.find(number);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: createHouseholdSchema }) input: CreateHousehold) {
    return this.households.create(user.id, input);
  }

  @Patch(":number")
  update(
    @CurrentUser() user: AuthUser,
    @Param("number", { schema: numberSchema }) number: number,
    @Body({ schema: updateHouseholdSchema }) input: UpdateHousehold,
  ) {
    return this.households.update(user.id, number, input);
  }
}
