import { Component } from "react";

export default class GlobalErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("La interfaz no pudo recuperarse de forma automática:", error, info);
  }

  handleRecovery = () => {
    window.location.replace("/");
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="global-recovery-screen" role="alert">
        <style>{`
          .global-recovery-screen {
            box-sizing: border-box;
            min-height: 100vh;
            min-height: 100dvh;
            padding: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #090b0d;
            color: #fffdf7;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          }
          .global-recovery-card {
            width: min(100%, 520px);
            padding: clamp(28px, 7vw, 44px);
            border: 2px solid #d4af37;
            border-radius: 22px;
            background: #15191e;
            text-align: center;
            box-shadow: 0 20px 60px rgba(0, 0, 0, .55);
          }
          .global-recovery-card h1 {
            margin: 0;
            font-size: clamp(2rem, 8vw, 3.2rem);
            line-height: 1.08;
          }
          .global-recovery-card p {
            margin: 18px 0 0;
            color: #e4dfd3;
            font-size: 1.08rem;
            line-height: 1.55;
          }
          .global-recovery-card button {
            width: 100%;
            min-height: 56px;
            margin-top: 26px;
            padding: 12px 20px;
            border: 2px solid #f2d775;
            border-radius: 14px;
            background: #d4af37;
            color: #1a1a1a;
            font: inherit;
            font-size: 1.05rem;
            font-weight: 800;
            cursor: pointer;
            touch-action: manipulation;
          }
          .global-recovery-card button:focus-visible {
            outline: 3px solid #fffdf7;
            outline-offset: 4px;
          }
        `}</style>
        <section className="global-recovery-card">
          <h1>No pudimos mostrar esta pantalla</h1>
          <p>
            Ocurrió un problema inesperado. Podés volver al inicio y continuar
            con la guía.
          </p>
          <button type="button" onClick={this.handleRecovery}>
            Volver al inicio
          </button>
        </section>
      </main>
    );
  }
}
