import { useMe } from "@squirrel/api-client";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
} from "@tanstack/react-router";
import { HomePage } from "./features/home/home-page";
import { SetupPage } from "./features/setup/setup-page";
import { RegisterPage } from "./features/sign-in/register-page";
import { SignInPage } from "./features/sign-in/sign-in-page";
import { AppStart } from "./shared/app-start";
import { NotFoundPage } from "./shared/not-found-page";

const rootRoute = createRootRoute({ component: AppStart, notFoundComponent: NotFoundPage });

// They follow the person: after signing in, creating a home or signing out, each leads to the page
// that fits.
function SignedOutOnly() {
  return useMe().data ? <Navigate to="/" replace /> : <Outlet />;
}
function WithoutHomeOnly() {
  const { data: me } = useMe();
  if (!me) return <Navigate to="/sign-in" replace />;
  // With a key, because what one person typed must not stay for the next one.
  return me.households.length > 0 ? <Navigate to="/" replace /> : <Outlet key={me.id} />;
}
function WithHomeOnly() {
  const { data: me } = useMe();
  if (!me) return <Navigate to="/sign-in" replace />;
  return me.households.length > 0 ? <Outlet /> : <Navigate to="/setup" replace />;
}

const signedOutPages = createRoute({
  getParentRoute: () => rootRoute,
  id: "signed-out",
  component: SignedOutOnly,
});
const withoutHomePages = createRoute({
  getParentRoute: () => rootRoute,
  id: "without-home",
  component: WithoutHomeOnly,
});
const withHomePages = createRoute({
  getParentRoute: () => rootRoute,
  id: "with-home",
  component: WithHomeOnly,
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
const setupRoute = createRoute({
  getParentRoute: () => withoutHomePages,
  path: "/setup",
  component: SetupPage,
});
const homeRoute = createRoute({
  getParentRoute: () => withHomePages,
  path: "/",
  component: HomePage,
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    signedOutPages.addChildren([signInRoute, registerRoute]),
    withoutHomePages.addChildren([setupRoute]),
    withHomePages.addChildren([homeRoute]),
  ]),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
