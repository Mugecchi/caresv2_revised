import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AppProviders } from "./app/providers";
import "./styles/globals.css";
import CursorGrid from "./components/CursorGrid";
import { initializeTheme } from "./stores/theme.store";

initializeTheme();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppProviders>
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        aria-hidden="true"
      >
        <CursorGrid
          cellSize={70}
          color="var(--primary)"
          radius={140}
          falloff="smooth"
          holdTime={400}
          fadeDuration={800}
          lineWidth={1.2}
          maxOpacity={1}
          fillOpacity={0}
          gridOpacity={0.05}
          cellRadius={0}
          clickPulse
          pulseSpeed={600}
          globalPointer
        />
      </div>
      <div className="relative z-10 min-h-dvh">
        <App />
      </div>
    </AppProviders>
  </React.StrictMode>
);
