import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { SessionService } from "../services/session.service";

export const authGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  await session.initialized;
  return session.isAuthenticated() || router.createUrlTree(["/login"]);
};

/** Sends people who are already signed in to the homepage. */
export const guestGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  await session.initialized;
  return !session.isAuthenticated() || router.createUrlTree(["/"]);
};
