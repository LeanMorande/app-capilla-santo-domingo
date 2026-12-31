import { useEffect, useRef, useState } from "react";
import { getModuleBySlug } from "../data/modules.js";
import triptico from "../data/triptico.js";
import {
  sanitizeTripticoCamera,
  validateTripticoData,
} from "../data/validation.js";
import {
  resolvePlayableAudioUrl,
  unlockAudio,
} from "../lib/audio.js";
import { clamp, fmtTime } from "../lib/utils.js";
import { Ic } from "./icons.jsx";
import NetworkStatus from "./NetworkStatus.jsx";
import PreparationView from "./PreparationView.jsx";
import RouteUnavailable from "./RouteUnavailable.jsx";

export default function TripticoView({ onNavigate }) {
  const module = getModuleBySlug("triptico");
  const zones = Array.isArray(triptico.scenes) ? triptico.scenes : [];
  const validation = validateTripticoData(triptico);
  const configuredDuration = zones.reduce(
    (maximum, zone) =>
      Number.isFinite(zone?.endTime)
        ? Math.max(maximum, zone.endTime)
        : maximum,
    0
  );
  const [activeZone, setActiveZone] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [startingPlayback, setStartingPlayback] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioStatus, setAudioStatus] = useState("none");
  const [audioError, setAudioError] = useState("");
  const [audioRevision, setAudioRevision] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const audioRef = useRef(null);
  const pendingSeekRef = useRef(0);
  const loadTokenRef = useRef(0);
  const playTokenRef = useRef(0);
  const safeActiveZone = clamp(activeZone, 0, Math.max(0, zones.length - 1), 0);
  const zone = zones[safeActiveZone] || null;
  const camera = sanitizeTripticoCamera(zone);
  const progressMax = duration > 0 ? duration : configuredDuration;

  useEffect(() => {
    setImageFailed(false);
  }, [triptico.imageUrl]);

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
    pendingSeekRef.current = 0;

    if (!audio || module?.status !== "active" || !triptico.audioUrl) {
      setAudioStatus("none");
      return undefined;
    }

    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    setAudioStatus("loading");

    resolvePlayableAudioUrl(triptico.audioUrl, { signal: controller?.signal })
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
        console.error("No se pudo preparar el audio del tríptico:", error);
        setAudioStatus("error");
        setAudioError(
          "No se pudo cargar el audio del tríptico. Revisá la conexión e intentá de nuevo."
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
  }, [audioRevision, module?.status]);

  if (!module || module.status === "hidden") {
    return (
      <RouteUnavailable
        title="Visor no disponible"
        message="Esta experiencia no forma parte de la publicación actual."
        onHome={() => onNavigate("/")}
      />
    );
  }

  if (module.status === "coming_soon") {
    return <PreparationView module={module} onHome={() => onNavigate("/")} />;
  }

  if (!validation.valid || !zone) {
    return (
      <RouteUnavailable
        title="Tríptico no disponible"
        message="Los tiempos o las zonas del tríptico no están listos para publicarse."
        onHome={() => onNavigate("/")}
      />
    );
  }

  const selectZoneFromTime = (time) => {
    const safeTime = clamp(time, 0, progressMax, 0);
    let nextZone = 0;
    zones.forEach((candidate, index) => {
      if (
        Number.isFinite(candidate.startTime) &&
        safeTime >= candidate.startTime
      ) {
        nextZone = index;
      }
    });
    setActiveZone(nextZone);
  };

  const seekAudio = (time, updateZone = true) => {
    const safeTime = clamp(time, 0, progressMax, 0);
    pendingSeekRef.current = safeTime;
    setCurrentTime(safeTime);
    if (updateZone) selectZoneFromTime(safeTime);

    const audio = audioRef.current;
    if (
      audio &&
      audioStatus === "ready" &&
      audio.readyState >= 1 &&
      Number.isFinite(audio.duration) &&
      audio.duration > 0
    ) {
      try {
        audio.currentTime = clamp(safeTime, 0, audio.duration, 0);
      } catch (error) {
        console.error("No se pudo desplazar el audio del tríptico:", error);
        setAudioError("No se pudo mover el audio. Intentá de nuevo.");
      }
    }
  };

  const jumpToZone = (index) => {
    const safeIndex = clamp(index, 0, zones.length - 1, 0);
    setActiveZone(safeIndex);
    seekAudio(zones[safeIndex].startTime, false);
  };

  const resetCamera = () => {
    audioRef.current?.pause();
    pendingSeekRef.current = 0;
    setActiveZone(0);
    setCurrentTime(0);
    seekAudio(0, false);
  };

  const retryAudioLoad = () => {
    setAudioError("");
    setAudioStatus("loading");
    setAudioRevision((revision) => revision + 1);
  };

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!triptico.audioUrl || !audio) {
      setAudioError(
        "El audio final aún no está publicado. Usá los botones de zona para probar la cámara."
      );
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

      console.error("No se pudo reproducir el audio del tríptico:", error);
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

  const scale = `scale(${camera.zoom})`;
  const transformOrigin = `${camera.originX * 100}% ${camera.originY * 100}%`;
  const audioNote =
    audioStatus === "loading"
      ? "Cargando audio…"
      : audioStatus === "ready"
        ? "Paneo y zoom sincronizados con el audio"
        : "Modo de prueba manual: elegí una zona para mover la cámara.";

  return (
    <main className="triptico-screen">
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={(event) => {
          const audio = event.currentTarget;
          const nextDuration = audio.duration;
          if (!Number.isFinite(nextDuration) || nextDuration <= 0) {
            console.error("El audio del tríptico no informó una duración válida.");
            setAudioStatus("error");
            setAudioError("El archivo de audio no tiene una duración válida.");
            return;
          }

          setDuration(nextDuration);
          setAudioStatus("ready");
          const requestedTime = clamp(pendingSeekRef.current, 0, nextDuration, 0);
          setCurrentTime(requestedTime);
          selectZoneFromTime(requestedTime);
          try {
            audio.currentTime = requestedTime;
          } catch (error) {
            console.error("No se pudo sincronizar el inicio del tríptico:", error);
            setAudioError("No se pudo sincronizar el audio con la cámara.");
          }
          if (configuredDuration > nextDuration) {
            console.warn(
              `El audio dura ${nextDuration.toFixed(1)} s, menos que las zonas configuradas (${configuredDuration} s).`
            );
          }
        }}
        onCanPlay={() => setAudioStatus("ready")}
        onTimeUpdate={(event) => {
          const time = event.currentTarget.currentTime || 0;
          setCurrentTime(time);
          selectZoneFromTime(time);
        }}
        onWaiting={() => setStartingPlayback(false)}
        onPlay={() => {
          setPlaying(true);
          setStartingPlayback(false);
        }}
        onPause={() => {
          setPlaying(false);
          setStartingPlayback(false);
        }}
        onEnded={() => setPlaying(false)}
        onError={() => {
          if (!triptico.audioUrl || loadTokenRef.current === 0) return;
          console.error("No se pudo leer el audio del tríptico.");
          setAudioStatus("error");
          setAudioError(
            "No se pudo leer el audio del tríptico. Tocá «Reintentar audio»."
          );
        }}
      />

      <header className="app-topbar triptico-topbar">
        <button
          type="button"
          className="app-icon-button"
          onClick={() => {
            audioRef.current?.pause();
            onNavigate("/");
          }}
          aria-label="Volver al inicio"
        >
          <Ic.ChL s={24} />
        </button>
        <div className="app-topbar-title">
          <span>Capilla de Santo Domingo</span>
          <strong>{triptico.title}</strong>
          <NetworkStatus compact />
        </div>
        <span className="app-topbar-balance" aria-hidden="true" />
      </header>

      <section className="triptico-workspace">
        <div className="triptico-viewport">
          {triptico.imageUrl && !imageFailed ? (
            <img
              className="triptico-image"
              src={triptico.imageUrl}
              alt={triptico.imageAlt || ""}
              decoding="async"
              draggable="false"
              onError={() => {
                console.error("No se pudo cargar la imagen del tríptico.");
                setImageFailed(true);
              }}
              style={{ transform: scale, transformOrigin }}
            />
          ) : (
            <div className="triptico-image-placeholder" aria-hidden="true">
              <Ic.Triptych s={96} />
            </div>
          )}
          <div className="triptico-vignette" />
          <button
            type="button"
            className="triptico-reset-button"
            onClick={resetCamera}
            aria-label="Restablecer cámara al inicio"
          >
            Restablecer cámara
          </button>
          <div className="triptico-caption" aria-live="polite">
            <span>
              Zona {safeActiveZone + 1} de {zones.length}
            </span>
            <h1>{zone.title}</h1>
            <p>{zone.caption}</p>
          </div>
        </div>
      </section>

      <section className="triptico-panel">
        <div className="triptico-zone-buttons" aria-label="Zonas del tríptico">
          {zones.map((item, index) => (
            <button
              type="button"
              key={item.id}
              className={index === safeActiveZone ? "active" : ""}
              aria-current={index === safeActiveZone ? "step" : undefined}
              onClick={() => jumpToZone(index)}
            >
              <span>{index + 1}</span>
              {item.title}
            </button>
          ))}
        </div>

        <div className="triptico-audio-row">
          <span className="audio-time">{fmtTime(currentTime)}</span>
          <input
            type="range"
            min="0"
            max={Math.max(progressMax, 0)}
            step="0.1"
            value={clamp(currentTime, 0, Math.max(progressMax, 0), 0)}
            onChange={(event) => seekAudio(Number(event.target.value))}
            aria-label="Progreso del tríptico"
          />
          <span className="audio-time">{fmtTime(progressMax)}</span>
          <button
            type="button"
            className="audio-play-button compact"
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
            {playing ? <Ic.Pause s={26} /> : <Ic.Play s={26} />}
          </button>
        </div>

        <p
          className={`audio-note ${audioError ? "audio-note-error" : ""}`}
          role={audioError ? "alert" : undefined}
        >
          {audioError || audioNote}
        </p>
        {audioError && triptico.audioUrl ? (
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
