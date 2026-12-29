import { useCallback, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { ThemeProvider } from "./contexts/theme-context";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { AdminPage } from "./pages/AdminPage";
import { Intro } from "./site/Intro";
import { PortfolioPage } from "./site/PortfolioPage";

function SiteShell() {
  const [introDone, setIntroDone] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const handleIntroComplete = useCallback(() => setIntroDone(true), []);

  return (
    <>
      <AnimatePresence>
        {!introDone && <Intro onComplete={handleIntroComplete} />}
      </AnimatePresence>
      {introDone && <PortfolioPage />}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/admin-login" element={<AdminLoginPage />} />
          <Route path="/admin/*" element={<AdminPage />} />
          <Route path="/" element={<SiteShell />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}
