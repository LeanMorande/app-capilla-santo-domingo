import { useEffect, useRef, useState } from "react";
import bautismo from "../data/bautismo.js";
import presbiterio from "../data/presbiterio.js";
import rosario from "../data/rosario.js";
import { validateAudioGuide } from "../data/validation.js";
import viacrucis from "../data/viacrucis.js";
import { getModuleBySlug } from "../data/modules.js";
import {
  resolvePlayableAudioUrl,
  unlockAudio,
} from "../lib/audio.js";
import { clamp, fmtTime } from "../lib/utils.js";
import { Ic } from "./icons.jsx";
import NetworkStatus from "./NetworkStatus.jsx";
import PreparationView from "./PreparationView.jsx";
import RouteUnavailable from "./RouteUnavailable.jsx";

const moduleContent = {
  bautismo,
  presbiterio,
  rosario,
  viacrucis,
};

export default function AudioGuideView({ slug, onNavigate }) {
  const module = getModuleBySlug(slug);
  const data = moduleContent[slug];
  const scenes = Array.isArray(data?.scenes) ? data.scenes : [];
  const validation = validateAudioGuide(data, {
    label: module?.title || "Guía de audio",
  });
  const [sceneIndex, setSceneIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [startingPlayback, setStartingPlayback] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioStatus, setAudioStatus] = useState("none");
  const [audioError, setAudioError] = useState("");
  const [audioRevision, setAudioRevision] = useState(0);
  const audioRef = useRef(null);
  const loadTokenRef = useRef(0);
  const playTokenRef = useRef(0);
  const scene = scenes[sceneIndex] || null;

  useEffect(() => {
    setSceneIndex(0);
  }, [slug]);

  useEffect(() => {
    const token = loadTokenRef.current + 1;
    loadTokenRef.current = token;
    playTokenRef.current += 1;

    const audio = audioRef.current;
    const controller =
      typeof AbortController === "function" ? new AbortController() : null;

    setPlaying(false);
    setStartingPlayback(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError("");

    if (!audio) return undefined;

    audio.pause();
    audio.removeAttribute("src");
    audio.load();

    if (module?.status !== "active" || !scene?.audioUrl) {
      setAudioStatus("none");
      return () => {
        controller?.abort();
        audio.pause();
      };
    }

    setAudioStatus("loading");
    resolvePlayableAudioUrl(scene.audioUrl, { signal: controller?.signal })
      .then((playableUrl) => {
        if (loadTokenRef.current !== token) return;
        audio.src = playableUrl;
        audio.load();
      })
      .catch((error) => {
        if (
          loadTokenRef.current !== token ||
          error?.name === "AbortError"
        ) {
          return;
        }
        console.error(
          `No se pudo preparar el audio de "${scene.title}":`,
          error
        );
        setAudioStatus("error");
        setAudioError(
          "No se pudo cargar el audio de esta escena. Revisá la conexión e intentá de nuevo."
        );
      });

    return () => {
      controller?.abort();
      if (loadTokenRef.current === token) loadTokenRef.current += 1;
      playTokenRef.current += 1;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, [audioRevision, module?.status, scene?.audioUrl, sceneIndex, slug]);

  const stopCurrentAudio = () => {
    audioRef.current?.pause();
    playTokenRef.current += 1;
    setPlaying(false);
    setStartingPlayback(false);
  };

  const goHome = () => {
    stopCurrentAudio();
    onNavigate("/");
  };

  if (!module || module.status === "hidden") {
    return (
      <RouteUnavailable
        title="Módulo no disponible"
        message="Este recorrido no forma parte de la publicación actual."
        onHome={goHome}
      />
    );
  }

  if (module.status === "coming_soon") {
    return <PreparationView module={module} onHome={goHome} />;
  }

  if (!validation.valid) {
    return (
      <RouteUnavailable
        title="Contenido no disponible"
        message="Los datos de este módulo están incompletos. Volvé al inicio e intentá más tarde."
        onHome={goHome}
      />
    );
  }

  if (!scene) {
    return (
      <RouteUnavailable
        title="Contenido en preparación"
        message="El módulo no tiene escenas publicadas todavía."
        onHome={goHome}
      />
    );
  }

  const goPrevious = () => {
    if (sceneIndex > 0) {
      stopCurrentAudio();
      setSceneIndex((index) => index - 1);
    }
  };

  const goNext = () => {
    stopCurrentAudio();
    if (sceneIndex < scenes.length - 1) {
      setSceneIndex((index) => index + 1);
      return;
    }
    onNavigate("/cierre");
  };

  const retryAudioLoad = () => {
    setAudioError("");
    setAudioStatus("loading");
    setAudioRevision((revision) => revision + 1);
  };

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!scene.audioUrl || !audio) {
      setAudioError("El audio de esta escena todavía no está publicado.");
      return;
    }

    if (!audio.paused) {
      audio.pause();
      return;
    }

    if (audioStatus !== "ready") {
      if (audioStatus === "error") retryAudioLoad();
      return;
    }

    const playToken = playTokenRef.current + 1;
    playTokenRef.current = playToken;
    unlockAudio();
    setAudioError("");
    setStartingPlayback(true);

    try {
      const playback = audio.play();
      if (playback && typeof playback.then === "function") {
        await playback;
      }
    } catch (error) {
      if (
        playTokenRef.current !== playToken ||
        error?.name === "AbortError"
      ) {
        return;
      }

      console.error("No se pudo reproducir el audio de la escena:", error);
      setStartingPlayback(false);
      setAudioError(
        error?.name === "NotAllowedError"
          ? "Tu navegador bloqueó el inicio. Tocá «Reintentar audio»."
          : "No se pudo iniciar el audio. Tocá «Reintentar audio»."
      );
    }
  };

  const retryPlayback = () => {
    if (audioStatus === "ready") {
      void togglePlayback();
      return;
    }
    retryAudioLoad();
  };

  const seek = (event) => {
    const audio = audioRef.current;
    if (!audio || duration <= 0 || audioStatus !== "ready") return;

    const target = clamp(Number(event.target.value), 0, duration, currentTime);
    try {
      audio.currentTime = target;
      setCurrentTime(target);
    } catch (error) {
      console.error("No se pudo desplazar la reproducción:", error);
      setAudioError("No se pudo mover el audio. Intentá de nuevo.");
    }
  };

  const progressMax = duration > 0 ? duration : 1;
  const audioNote =
    audioStatus === "loading"
      ? "Cargando audio…"
      : audioStatus === "ready"
        ? "Audio listo para reproducir"
        : "Audio e imagen pendientes de publicación; podés avanzar entre escenas.";

  return (
    <main className="guide-screen">
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={(event) => {
          const nextDuration = event.currentTarget.duration;
          if (Number.isFinite(nextDuration) && nextDuration > 0) {
            setDuration(nextDuration);
            setAudioStatus("ready");
            return;
          }
          console.error("El audio cargado no informó una duración válida.");
          setAudioStatus("error");
          setAudioError("El archivo de audio no tiene una duración válida.");
        }}
        onCanPlay={() => setAudioStatus("ready")}
        onTimeUpdate={(event) =>
          setCurrentTime(event.currentTarget.currentTime || 0)
        }
        onWaiting={() => setStartingPlayback(false)}
        onPlay={() => {
          setPlaying(true);
          setStartingPlayback(false);
        }}
        onPause={() => {
          setPlaying(false);
          setStartingPlayback(false);
        }}
        onEnded={() => {
          setPlaying(false);
          if (sceneIndex < scenes.length - 1) {
            setSceneIndex((index) => index + 1);
          }
        }}
        onError={() => {
          if (!scene.audioUrl || loadTokenRef.current === 0) return;
          console.error("No se pudo cargar el audio:", scene.audioUrl);
          setAudioStatus("error");
          setAudioError(
            "No se pudo leer el audio de esta escena. Tocá «Reintentar audio»."
          );
        }}
      />

      <header className="app-topbar">
        <button
          type="button"
          className="app-icon-button"
          onClick={goHome}
          aria-label="Volver al inicio"
        >
          <Ic.ChL s={24} />
        </button>
        <div className="app-topbar-title">
          <span>{module.title}</span>
          <strong>
            Escena {sceneIndex + 1} de {scenes.length}
          </strong>
          <NetworkStatus compact />
        </div>
        <span className="app-topbar-balance" aria-hidden="true" />
      </header>

      <section className="guide-stage" aria-live="polite">
        {scene.imageUrl ? (
          <img
            className="guide-scene-image"
            src={scene.imageUrl}
            alt={scene.imageAlt || ""}
            decoding="async"
          />
        ) : (
          <div className="guide-scene-placeholder" aria-hidden="true">
            <Ic.Cross s={92} />
          </div>
        )}
        <div className="guide-stage-shade" />
        <div className="guide-copy">
          <p className="guide-scene-label">
            {scene.subtitle || `Escena ${sceneIndex + 1}`}
          </p>
          <h1>{scene.title}</h1>
          <p>
            {scene.body ||
              "El texto de esta escena se publicará junto con su material definitivo."}
          </p>
        </div>
      </section>

      <section className="guide-controls" aria-label="Controles del audio">
        <div className="audio-progress-row">
          <span className="audio-time">{fmtTime(currentTime)}</span>
          <input
            type="range"
            min="0"
            max={progressMax}
            step="0.1"
            value={clamp(currentTime, 0, progressMax, 0)}
            onChange={seek}
            disabled={audioStatus !== "ready" || duration <= 0}
            aria-label="Progreso del audio"
          />
          <span className="audio-time">{fmtTime(duration)}</span>
        </div>

        <div className="audio-button-row">
          <button
            type="button"
            className="app-secondary app-button"
            onClick={goPrevious}
            disabled={sceneIndex === 0}
          >
            <Ic.ChL s={24} />
            Anterior
          </button>
          <button
            type="button"
            className="audio-play-button"
            onClick={togglePlayback}
            disabled={
              startingPlayback ||
              audioStatus === "loading" ||
              audioStatus === "error"
            }
            aria-busy={startingPlayback || audioStatus === "loading"}
            aria-label={
              startingPlayback
                ? "Iniciando audio"
                : playing
                  ? "Pausar audio"
                  : "Reproducir audio"
            }
          >
            {playing ? <Ic.Pause s={30} /> : <Ic.Play s={30} />}
          </button>
          <button
            type="button"
            className="app-secondary app-button"
            onClick={goNext}
          >
            {sceneIndex === scenes.length - 1 ? "Finalizar" : "Siguiente"}
            <Ic.ChR s={24} />
          </button>
        </div>

        <p
          className={`audio-note ${audioError ? "audio-note-error" : ""}`}
          role={audioError ? "alert" : undefined}
        >
          {audioError || audioNote}
        </p>
        {audioError && scene.audioUrl ? (
          <button
            type="button"
            className="audio-retry-button"
            onClick={retryPlayback}
          >
            Reintentar audio
          </button>
        ) : null}
      </section>
    </main>
  );
}
