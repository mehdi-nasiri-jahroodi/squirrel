import type { ComponentType, ReactNode } from "react";

export type NavLinkProps = {
  href: string;
  "aria-current": "page" | undefined;
  className: string;
  children: ReactNode;
};

// The link of the app's router, so this package does not need to know the router.
export type NavLink = ComponentType<NavLinkProps>;

export type NavItem = { label: string; href: string; isOpen: boolean };
