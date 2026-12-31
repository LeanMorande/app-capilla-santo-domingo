import { useCallback, useEffect, useState } from "react";
import HomeHub from "./components/HomeHub.jsx";
import AudioGuideView from "./components/AudioGuideView.jsx";
import TripticoView from "./components/TripticoView.jsx";
import FeedbackScreen from "./components/FeedbackScreen.jsx";
import RouteUnavailable from "./components/RouteUnavailable.jsx";
import { CSS } from "./styles/css.js";

function normalizePath(pathname) {
  const path = String(pathname || "/").replace(/\/+$/, "");
  return path || "/";
}

function useAppRouter() {
  const [pathname, setPathname] = useState(() =>
    normalizePath(window.location.pathname)
  );

  useEffect(() => {
    const handlePopState = () =>
      setPathname(normalizePath(window.location.pathname));
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback((nextPath) => {
    const path = normalizePath(nextPath);
    if (path !== normalizePath(window.location.pathname)) {
      window.history.pushState(null, "", path);
    }
    setPathname(path);
    window.scrollTo(0, 0);
  }, []);

  return { pathname, navigate };
}

function Route({ pathname, navigate }) {
  if (pathname === "/") {
    return <HomeHub onNavigate={navigate} />;
  }

  if (pathname === "/triptico") {
    return <TripticoView onNavigate={navigate} />;
  }

  if (pathname === "/cierre") {
    return <FeedbackScreen onHome={() => navigate("/")} />;
  }

  const moduleMatch = pathname.match(/^\/modulo\/([^/]+)$/);
  if (moduleMatch) {
    let slug = moduleMatch[1].toLowerCase();
    try {
      slug = decodeURIComponent(slug);
    } catch {
      return (
        <RouteUnavailable
          title="Dirección no válida"
          message="La dirección de este recorrido no se pudo interpretar."
          onHome={() => navigate("/")}
        />
      );
    }
    return <AudioGuideView key={slug} slug={slug} onNavigate={navigate} />;
  }

  return (
    <RouteUnavailable
      title="Página no encontrada"
      message="La página solicitada no forma parte de esta guía."
      onHome={() => navigate("/")}
    />
  );
}

export default function App() {
  const { pathname, navigate } = useAppRouter();

  return (
    <div className="app-shell">
      <style>{CSS}</style>
      <Route pathname={pathname} navigate={navigate} />
    </div>
  );
}
