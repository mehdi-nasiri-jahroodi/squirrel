import { useMe } from "@squirrel/api-client";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
} from "@tanstack/react-router";
import { HomePage } from "./features/home/home-page";
import { RegisterPage } from "./features/sign-in/register-page";
import { SignInPage } from "./features/sign-in/sign-in-page";
import { AppStart } from "./shared/app-start";
import { NotFoundPage } from "./shared/not-found-page";

const rootRoute = createRootRoute({ component: AppStart, notFoundComponent: NotFoundPage });

// Both follow the person: after signing in or out, they lead to the page that fits.
function SignedOutOnly() {
  return useMe().data ? <Navigate to="/" replace /> : <Outlet />;
}
function SignedInOnly() {
  return useMe().data ? <Outlet /> : <Navigate to="/sign-in" replace />;
}

const signedOutPages = createRoute({
  getParentRoute: () => rootRoute,
  id: "signed-out",
  component: SignedOutOnly,
});
const signedInPages = createRoute({
  getParentRoute: () => rootRoute,
  id: "signed-in",
  component: SignedInOnly,
});

const signInRoute = createRoute({
  getParentRoute: () => signedOutPages,
  path: "/sign-in",
  // The API sends the person back with a code when Google did not work out.
  validateSearch: ({ error }: Record<string, unknown>): { error?: string } =>
    typeof error === "string" ? { error } : {},
  component: SignInPage,
});
const registerRoute = createRoute({
  getParentRoute: () => signedOutPages,
  path: "/register",
  component: RegisterPage,
});
const homeRoute = createRoute({
  getParentRoute: () => signedInPages,
  path: "/",
  component: HomePage,
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    signedOutPages.addChildren([signInRoute, registerRoute]),
    signedInPages.addChildren([homeRoute]),
  ]),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
