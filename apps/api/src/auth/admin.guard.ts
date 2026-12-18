import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { verifyToken } from "./token";

// Put on every admin route. Needs "Authorization: Bearer <token>" from /auth/login.
@Injectable()
export class AdminGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<Request>();
    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!(await verifyToken(token))) throw new UnauthorizedException("Please sign in");
    return true;
  }
}
