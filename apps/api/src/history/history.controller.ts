import { Controller, Get, Query } from "@nestjs/common";
import { type HistoryFilters, historySchema } from "./history.schemas.js";
import { HistoryService } from "./history.service.js";

@Controller("history")
export class HistoryController {
  constructor(private readonly history: HistoryService) {}

  @Get()
  list(@Query({ schema: historySchema }) filters: HistoryFilters) {
    return this.history.list(filters);
  }
}
