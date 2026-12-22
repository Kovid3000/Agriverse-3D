import React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import AgriverseApp from "./AgriverseApp.jsx";
import { ThemeProvider } from "./theme/ThemeProvider.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider><AgriverseApp /></ThemeProvider>
  </React.StrictMode>
);
