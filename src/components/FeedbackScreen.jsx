import { useEffect, useRef, useState } from "react";
import { appDefaults } from "../config/defaults.js";
import { FEEDBACK_ENDPOINT } from "../config/runtime.js";
import { Ic } from "./icons.jsx";

export default function FeedbackScreen({ onHome }) {
  const feedback = appDefaults.feedback;
  const [phase, setPhase] = useState(1);
  const [timeLeft, setTimeLeft] = useState(feedback.countdownSeconds);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [sendState, setSendState] = useState("idle");
  const [sendMessage, setSendMessage] = useState("");
  const feedbackRequestRef = useRef(null);

  useEffect(() => {
    if (timeLeft <= 0) {
      setPhase(2);
      return undefined;
    }
    const timer = window.setTimeout(
      () => setTimeLeft((seconds) => seconds - 1),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [timeLeft]);

  useEffect(
    () => () => {
      const request = feedbackRequestRef.current;
      if (request) {
        feedbackRequestRef.current = null;
        request.timedOut = true;
        request.controller?.abort();
      }
    },
    []
  );

  const selectRating = (value) => {
    setRating(value);
    setSendState("idle");
    setSendMessage("");
  };

  const handleSendFeedback = async () => {
    if (rating === 0 || sendState === "sending") return;

    if (!FEEDBACK_ENDPOINT.trim()) {
      setSendState("error");
      setSendMessage(
        "El envío aún no está habilitado. Gracias por probar la calificación."
      );
      return;
    }

    setSendState("sending");
    setSendMessage("");
    const request = {
      controller:
        typeof AbortController === "function" ? new AbortController() : null,
      timedOut: false,
    };
    feedbackRequestRef.current = request;
    let timeout;
    const timeoutError = new Promise((_, reject) => {
      timeout = window.setTimeout(() => {
        request.timedOut = true;
        request.controller?.abort();
        const error = new Error("El envío superó el tiempo máximo.");
        error.name = "TimeoutError";
        reject(error);
      }, 12000);
    });

    try {
      const response = await Promise.race([
        fetch(FEEDBACK_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stars: rating,
            comment: comment.trim(),
            source: "capilla-santo-domingo",
          }),
          signal: request.controller?.signal,
        }),
        timeoutError,
      ]);
      if (feedbackRequestRef.current !== request) return;
      if (!response.ok) {
        throw new Error(`El endpoint respondió con estado ${response.status}`);
      }
      setSendState("success");
      setSendMessage("¡Muchas gracias por tu valoración!");
    } catch (error) {
      if (feedbackRequestRef.current !== request) return;
      console.error("No se pudo enviar la opinión:", error);
      setSendState("error");
      setSendMessage(
        request.timedOut || error?.name === "TimeoutError"
          ? "El envío tardó demasiado. Revisá tu conexión e intentá de nuevo."
          : "No pudimos enviar la opinión. Revisá tu conexión e intentá de nuevo."
      );
    } finally {
      window.clearTimeout(timeout);
      if (feedbackRequestRef.current === request) {
        feedbackRequestRef.current = null;
      }
    }
  };

  return (
    <main className="splash feedback-screen">
      <div className="feedback-background" />
      <div className={phase === 2 ? "sveil sveil-fin feedback-veil" : "sveil"} />

      <div className="scontent fin-content">
        {phase === 1 && (
          <section className="fin-paz" aria-label="Despedida">
            <div className="semb fin-semb">
              <Ic.Cross s={40} />
            </div>
            <h1 className="stitle">{feedback.farewellTitle}</h1>
            <div className="sdiv" />
            <p className="stext">{feedback.farewellText}</p>
            <p className="fin-count" aria-live="polite">
              La calificación estará lista en {timeLeft}{" "}
              {timeLeft === 1 ? "segundo" : "segundos"}…
            </p>
          </section>
        )}

        {phase === 2 && (
          <section className="fin-eval">
            <header className="fin-eval-head">
              <div className="semb fin-semb">
                <Ic.Cross s={44} />
              </div>
              <h1 className="fin-eval-title">¿Qué te pareció el recorrido?</h1>
              {rating === 0 && sendState !== "success" && (
                <p className="fin-eval-sub">Tocá una estrella para calificar.</p>
              )}
            </header>

            <div
              className={`fin-stars ${rating === 0 ? "idle" : ""}`}
              role="radiogroup"
              aria-label="Califica esta experiencia"
              onMouseLeave={() => setHover(0)}
            >
              {[1, 2, 3, 4, 5].map((value) => {
                const active = value <= (hover || rating);
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value} ${
                      value === 1 ? "estrella" : "estrellas"
                    }`}
                    className={`fin-star-btn ${active ? "on" : ""}`}
                    style={{ "--i": value - 1 }}
                    disabled={sendState === "sending"}
                    onMouseEnter={() => setHover(value)}
                    onFocus={() => setHover(value)}
                    onBlur={() => setHover(0)}
                    onClick={() => selectRating(value)}
                  >
                    <Ic.Star s={54} />
                  </button>
                );
              })}
            </div>

            {rating > 0 && sendState !== "success" && (
              <>
                <div className="fin-confirm" role="status" aria-live="polite">
                  <p className="fin-confirm-main">
                    Seleccionaste {rating}{" "}
                    {rating === 1 ? "estrella" : "estrellas"}
                  </p>
                  <p className="fin-confirm-sub">
                    Podés tocar otra estrella si querés cambiar la nota.
                  </p>
                </div>

                <div className="feedback-form">
                  <label className="feedback-label" htmlFor="feedback-comment">
                    {rating === 5
                      ? "¿Qué fue lo que más te gustó?"
                      : "¿Qué podríamos mejorar?"}
                  </label>
                  <textarea
                    id="feedback-comment"
                    className="feedback-ta"
                    rows={3}
                    maxLength={500}
                    placeholder="Escribí aquí tu opinión…"
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    disabled={sendState === "sending"}
                  />
                  <button
                    type="button"
                    className="btn gold-send"
                    onClick={handleSendFeedback}
                    disabled={sendState === "sending"}
                    aria-busy={sendState === "sending"}
                  >
                    {sendState === "sending"
                      ? "Enviando…"
                      : "Enviar opinión"}
                  </button>
                </div>
              </>
            )}

            {sendMessage && (
              <p
                className={`feedback-status ${sendState}`}
                role={sendState === "error" ? "alert" : "status"}
              >
                {sendMessage}
              </p>
            )}

            <button
              type="button"
              onClick={onHome}
              className="btn gold big start fin-home"
            >
              Volver al inicio
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
