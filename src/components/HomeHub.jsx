import { getVisibleModules } from "../data/modules.js";
import { Ic } from "./icons.jsx";
import NetworkStatus from "./NetworkStatus.jsx";

const moduleIcons = {
  baptism: Ic.Baptism,
  presbytery: Ic.Church,
  rosary: Ic.Rosary,
  stations: Ic.Stations,
  triptych: Ic.Triptych,
};

export default function HomeHub({ onNavigate }) {
  const visibleModules = getVisibleModules();

  return (
    <main className="hub-screen">
      <header className="hub-hero">
        <span className="hub-cross" aria-hidden="true">
          <Ic.Cross s={42} />
        </span>
        <p className="hub-kicker">Guía audiovisual · acceso por QR</p>
        <h1>Capilla de Santo Domingo</h1>
        <p className="hub-intro">
          Elegí una experiencia. Los textos, imágenes y botones están diseñados
          para leerse y tocarse con comodidad.
        </p>
        <NetworkStatus />
      </header>

      <section className="hub-modules" aria-labelledby="hub-modules-title">
        <div className="hub-section-heading">
          <h2 id="hub-modules-title">Recorridos disponibles</h2>
          <span>{visibleModules.length} módulos</span>
        </div>

        <div className="hub-grid">
          {visibleModules.map((module) => {
            const Icon = moduleIcons[module.icon] || Ic.Cross;
            const comingSoon = module.status === "coming_soon";

            return (
              <button
                key={module.id}
                type="button"
                className={`hub-card hub-card-${module.icon}`}
                onClick={() => onNavigate(module.route)}
                aria-label={`${module.title}${
                  comingSoon ? ", próximamente" : ""
                }`}
              >
                <span className="hub-card-icon" aria-hidden="true">
                  <Icon s={34} />
                </span>
                <span className="hub-card-copy">
                  <strong>{module.title}</strong>
                  <span>{module.subtitle}</span>
                </span>
                <span
                  className={`hub-status ${
                    comingSoon ? "coming-soon" : "available"
                  }`}
                >
                  {comingSoon ? "Próximamente" : "Disponible"}
                </span>
                <span className="hub-card-arrow" aria-hidden="true">
                  <Ic.ChR s={22} />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <footer className="hub-footer">
        <button
          type="button"
          className="hub-feedback-link"
          onClick={() => onNavigate("/cierre")}
        >
          Valorar la experiencia
          <Ic.ChR s={18} />
        </button>
        <p>Contenido gratuito · Sin registro de datos personales</p>
      </footer>
    </main>
  );
}
