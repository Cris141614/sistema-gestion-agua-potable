import { Body, Controller, Param, Patch, Post } from "@nestjs/common";
import { z } from "zod";
import { type AuthUser, CurrentUser } from "../auth/current-user.decorator.js";
import { numberSchema } from "../households/households.schemas.js";
import { type CreateMeter, createMeterSchema, type UpdateMeter, updateMeterSchema } from "./meters.schemas.js";
import { MetersService } from "./meters.service.js";

@Controller("households/:number/meters")
export class MetersController {
  constructor(private readonly meters: MetersService) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Param("number", { schema: numberSchema }) number: number,
    @Body({ schema: createMeterSchema }) input: CreateMeter,
  ) {
    return this.meters.create(user.id, number, input);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("number", { schema: numberSchema }) number: number,
    @Param("id", { schema: z.uuid() }) id: string,
    @Body({ schema: updateMeterSchema }) input: UpdateMeter,
  ) {
    return this.meters.update(user.id, number, id, input);
  }
}
