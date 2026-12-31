import { Ic } from "./icons.jsx";

export default function RouteUnavailable({ title, message, onHome }) {
  return (
    <main className="state-screen">
      <div className="state-card">
        <span className="state-icon state-icon-muted" aria-hidden="true">
          <Ic.Cross s={40} />
        </span>
        <p className="state-kicker">Capilla de Santo Domingo</p>
        <h1>{title}</h1>
        <p>{message}</p>
        <button type="button" className="app-primary app-button" onClick={onHome}>
          <Ic.Home s={22} />
          Volver al inicio
        </button>
      </div>
    </main>
  );
}
