import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { eq } from "drizzle-orm";
import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { Database } from "../db/database.js";
import { profiles, sessions, userRoles } from "../db/schema.js";
import { env } from "../env.js";
import type { AuthRequest, AuthUser } from "./current-user.decorator.js";
import { Public } from "./public.decorator.js";

const issuer = `${env.SUPABASE_URL}/auth/v1`;
const jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));

// Los demas errores son fallas del servidor y no deben cerrar la sesion del usuario
const invalidTokenErrors = [
  errors.JWTExpired,
  errors.JWTInvalid,
  errors.JWTClaimValidationFailed,
  errors.JWSInvalid,
  errors.JWSSignatureVerificationFailed,
  errors.JOSEAlgNotAllowed,
  errors.JOSENotSupported,
  errors.JWKSNoMatchingKey,
  errors.JWKSMultipleMatchingKeys,
];

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly database: Database,
  ) {}

  async canActivate(context: ExecutionContext) {
    if (this.reflector.getAllAndOverride(Public, [context.getHandler(), context.getClass()])) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthRequest>();
    const { userId, sessionId } = await this.verifyToken(request.headers.authorization);
    // Un token sigue firmado hasta que vence, aunque la sesion ya se haya cerrado
    if (!(await this.isSessionOpen(sessionId))) throw new UnauthorizedException();
    const user = await this.findActiveUser(userId);

    // encargado es el unico rol confirmado en SPEC seccion 3
    if (!user?.roles.includes("encargado")) throw new ForbiddenException();

    request.user = user;
    return true;
  }

  private async verifyToken(authorization?: string) {
    const token = authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw new UnauthorizedException();

    try {
      const { payload } = await jwtVerify<{ sub: string; session_id: string }>(token, jwks, {
        algorithms: ["ES256"],
        issuer,
        audience: "authenticated",
        requiredClaims: ["sub", "exp", "session_id"],
      });
      return { userId: payload.sub, sessionId: payload.session_id };
    } catch (error) {
      if (invalidTokenErrors.some((type) => error instanceof type)) {
        throw new UnauthorizedException();
      }
      throw error;
    }
  }

  private async isSessionOpen(id: string) {
    const rows = await this.database.orm
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.id, id));
    return rows.length > 0;
  }

  private async findActiveUser(id: string): Promise<AuthUser | undefined> {
    const rows = await this.database.orm
      .select({
        displayName: profiles.displayName,
        isActive: profiles.isActive,
        role: userRoles.role,
      })
      .from(profiles)
      .innerJoin(userRoles, eq(userRoles.userId, profiles.id))
      .where(eq(profiles.id, id));

    if (!rows[0]?.isActive) return undefined;
    return { id, displayName: rows[0].displayName, roles: rows.map((row) => row.role) };
  }
}
