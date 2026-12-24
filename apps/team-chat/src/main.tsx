import "@culmen/tokens/theme.css";
import "./app.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app.tsx";
import { createSampleService } from "./chat/sample-service.ts";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App service={createSampleService()} />
  </StrictMode>,
);
