import { Ic } from "./icons.jsx";

export default function PreparationView({ module, onHome }) {
  return (
    <main className="state-screen">
      <div className="state-card">
        <span className="state-icon" aria-hidden="true">
          <Ic.Clock s={40} />
        </span>
        <p className="state-kicker">Próximamente</p>
        <h1>{module.title}</h1>
        <p>
          Estamos preparando el audio, las imágenes y los textos de esta
          experiencia. Pronto estará disponible desde este mismo acceso.
        </p>
        <button type="button" className="app-primary app-button" onClick={onHome}>
          <Ic.Home s={22} />
          Volver al inicio
        </button>
      </div>
    </main>
  );
}
