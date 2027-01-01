import { createQueryClient } from "@squirrel/api-client";
import { setUpTranslations } from "@squirrel/i18n";
import { DirectionProvider, ToastProvider } from "@squirrel/ui";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";
import { router } from "./router";

function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  );
}

// Vite replaces DEV with false in the live build and then leaves the whole import out.
async function choosePage() {
  if (import.meta.env.DEV && window.location.pathname === "/dev/kitchen-sink") {
    return (await import("./dev/kitchen-sink")).KitchenSink;
  }
  if (import.meta.env.DEV && window.location.pathname === "/dev/kitchen-sink/page") {
    return (await import("./dev/layout/sample-page")).SamplePage;
  }
  return App;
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
      <QueryClientProvider client={createQueryClient()}>
        <Page />
      </QueryClientProvider>
    </DirectionProvider>
  </StrictMode>,
);
