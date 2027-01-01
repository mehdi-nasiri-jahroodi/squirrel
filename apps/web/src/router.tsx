import { useMe } from "@squirrel/api-client";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
} from "@tanstack/react-router";
import { HomePage } from "./features/home/home-page";
import { InvitePage } from "./features/invite/invite-page";
import { readWaitingInvite } from "./features/invite/waiting-invite";
import { PeoplePage } from "./features/people/people-page";
import { SetupPage } from "./features/setup/setup-page";
import { RegisterPage } from "./features/sign-in/register-page";
import { SignInPage } from "./features/sign-in/sign-in-page";
import { AppStart } from "./shared/app-start";
import { NotFoundPage } from "./shared/not-found-page";
import { chooseHome, useOpenHome, useRememberHome } from "./shared/open-home";

const rootRoute = createRootRoute({ component: AppStart, notFoundComponent: NotFoundPage });

// These follow the person: after signing in or out, each leads to the page that fits.
function SignedOutOnly() {
  return useMe().data ? <Navigate to="/" replace /> : <Outlet />;
}
function SignedInOnly() {
  const { data: me } = useMe();
  // With a key, because what one person typed must not stay for the next one.
  return me ? <Outlet key={me.id} /> : <Navigate to="/sign-in" replace />;
}

// Shows nothing itself. It leads to an invite that waits for this sign-in, to a home, or to creating
// the first one.
function Start() {
  const { data: me } = useMe();
  if (!me) return null;
  const secret = readWaitingInvite();
  if (secret) return <Navigate to="/invite" hash={secret} replace />;
  const home = chooseHome(me);
  if (!home) return <Navigate to="/setup" replace />;
  return <Navigate to="/homes/$householdId" params={{ householdId: home.id }} replace />;
}

// Everything that belongs to one home. The home is part of the address, so two tabs can show two.
function OneHome() {
  const home = useOpenHome();
  useRememberHome(home?.id);
  // With a key, because what was typed for one home must not move to another.
  return home ? <Outlet key={home.id} /> : <Navigate to="/" replace />;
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
const oneHomePages = createRoute({
  getParentRoute: () => signedInPages,
  path: "/homes/$householdId",
  component: OneHome,
});

// For everyone, signed in or not.
const inviteRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/invite",
  component: InvitePage,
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
const startRoute = createRoute({
  getParentRoute: () => signedInPages,
  path: "/",
  component: Start,
});
const setupRoute = createRoute({
  getParentRoute: () => signedInPages,
  path: "/setup",
  component: SetupPage,
});
const homeRoute = createRoute({
  getParentRoute: () => oneHomePages,
  path: "/",
  component: HomePage,
});
const peopleRoute = createRoute({
  getParentRoute: () => oneHomePages,
  path: "/people",
  component: PeoplePage,
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    inviteRoute,
    signedOutPages.addChildren([signInRoute, registerRoute]),
    signedInPages.addChildren([
      startRoute,
      setupRoute,
      oneHomePages.addChildren([homeRoute, peopleRoute]),
    ]),
  ]),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
