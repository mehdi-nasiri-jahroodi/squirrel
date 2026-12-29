import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HealthPage } from "./features/health/health-page";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no element with the ID root");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient()}>
      <HealthPage />
    </QueryClientProvider>
  </StrictMode>,
);
