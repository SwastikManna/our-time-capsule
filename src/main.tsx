import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { installThemePreviewListener } from "./lib/themePreview";

installThemePreviewListener();

createRoot(document.getElementById("root")!).render(<App />);
