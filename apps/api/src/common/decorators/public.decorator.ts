import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";

/**
 * Marks a route as not requiring authentication. Since JwtAuthGuard is registered globally
 * (secure-by-default), this is the only way to expose an unauthenticated endpoint (e.g. login).
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
