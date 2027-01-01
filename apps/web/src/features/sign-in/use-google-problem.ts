import { useTranslation } from "@squirrel/i18n";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";

// The text for the code in the address after Google did not work out. The code itself is never
// shown, because anyone can write one into a link.
export function useGoogleProblem() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { error } = useSearch({ from: "/signed-out/sign-in" });
  const [code] = useState(error);

  // Otherwise a reload or a bookmark would show the old problem again.
  useEffect(() => {
    if (error) void navigate({ to: "/sign-in", replace: true });
  }, [error, navigate]);

  if (!code) return undefined;
  if (code === "account_not_linked") return t("sign_in.google_has_password.error");
  if (code === "access_denied") return t("sign_in.google_cancelled.error");
  return t("common.google.error");
}
