import { useEffect, useState } from "react";

function readConnectionState() {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

export default function NetworkStatus({ compact = false }) {
  const [online, setOnline] = useState(readConnectionState);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const updateOnline = () => setOnline(true);
    const updateOffline = () => setOnline(false);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOffline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOffline);
    };
  }, []);

  return (
    <span
      className={`network-status ${online ? "online" : "offline"} ${
        compact ? "compact" : ""
      }`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      title={
        online
          ? "La conexión permite cargar el contenido audiovisual."
          : "Sin conexión: las imágenes nuevas y los audios pueden no cargar."
      }
    >
      <span className="network-status-dot" aria-hidden="true" />
      {online ? "En línea" : "Sin conexión"}
    </span>
  );
}
