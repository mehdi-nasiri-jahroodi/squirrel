import { setUpTranslations } from "@squirrel/i18n";
import { DirectionProvider } from "@squirrel/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";
import { HealthPage } from "./features/health/health-page";

// Vite replaces DEV with false in the live build and then leaves the whole import out.
async function choosePage() {
  if (import.meta.env.DEV && window.location.pathname === "/dev/kitchen-sink") {
    return (await import("./dev/kitchen-sink")).KitchenSink;
  }
  if (import.meta.env.DEV && window.location.pathname === "/dev/kitchen-sink/page") {
    return (await import("./dev/layout/sample-page")).SamplePage;
  }
  return HealthPage;
}

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no element with the ID root");

const { language, direction } = await setUpTranslations("en");
document.documentElement.lang = language;
document.documentElement.dir = direction;

const Page = await choosePage();
createRoot(root).render(
  <StrictMode>
    <DirectionProvider direction={direction}>
      <QueryClientProvider client={new QueryClient()}>
        <Page />
      </QueryClientProvider>
    </DirectionProvider>
  </StrictMode>,
);
