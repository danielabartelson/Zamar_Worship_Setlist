import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { fixHomeScreenHeight } from "./lib/homeScreenHeight";

fixHomeScreenHeight();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
