import { Controller, Get } from "@nestjs/common";
import { type AuthUser, CurrentUser } from "./current-user.decorator.js";

@Controller("me")
export class MeController {
  @Get()
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
