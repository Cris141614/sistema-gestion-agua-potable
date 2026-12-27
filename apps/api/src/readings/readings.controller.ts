import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { z } from "zod";
import { type AuthUser, CurrentUser } from "../auth/current-user.decorator.js";
import { numberSchema } from "../households/households.schemas.js";
import {
  chooseReadingSchema,
  type CorrectReading,
  correctReadingSchema,
  type CreateReading,
  createReadingSchema,
} from "./readings.schemas.js";
import { ReadingsService } from "./readings.service.js";

@Controller()
export class ReadingsController {
  constructor(private readonly readings: ReadingsService) {}

  @Get("readings")
  list() {
    return this.readings.list();
  }

  @Get("households/:number/readings")
  find(@Param("number", { schema: numberSchema }) number: number) {
    return this.readings.find(number);
  }

  @Post("households/:number/readings")
  create(
    @CurrentUser() user: AuthUser,
    @Param("number", { schema: numberSchema }) number: number,
    @Body({ schema: createReadingSchema }) input: CreateReading,
  ) {
    return this.readings.create(user.id, number, input);
  }

  @Post("households/:number/readings/:id/correction")
  correct(
    @CurrentUser() user: AuthUser,
    @Param("number", { schema: numberSchema }) number: number,
    @Param("id", { schema: z.uuid() }) id: string,
    @Body({ schema: correctReadingSchema }) input: CorrectReading,
  ) {
    return this.readings.correct(user.id, number, id, input);
  }

  @Post("households/:number/readings/:id/choice")
  choose(
    @CurrentUser() user: AuthUser,
    @Param("number", { schema: numberSchema }) number: number,
    @Param("id", { schema: z.uuid() }) id: string,
    @Body({ schema: chooseReadingSchema }) { reason }: { reason: string },
  ) {
    return this.readings.choose(user.id, number, id, reason);
  }
}
