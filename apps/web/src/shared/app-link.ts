import { TextLink } from "@squirrel/ui";
import { createLink } from "@tanstack/react-router";

// Our link, with the addresses of the app checked by the type check.
export const AppLink = createLink(TextLink);
