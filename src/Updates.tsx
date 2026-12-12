import { useEffect, useRef, useState, type RefObject } from "react";
import { X } from "lucide-react";
declare const __APP_VERSION__: string;

// Keep this mounted across navigation. Only the tab requesting an update reloads.
export function Updates({
  settings,
  blocked,
  saving,
}: {
  settings: boolean;
  blocked: boolean;
  saving: RefObject<boolean>;
}) {
  const [state, set] = useState<"idle" | "waiting" | "activated">("idle");
  const [hidden, hide] = useState(false);
  const [busy, applying] = useState(false);
  const [message, report] = useState("");
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const requested = useRef(false);
  const check = useRef<() => void>(() => {});
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
      report(
        "Mises à jour automatiques indisponibles dans ce navigateur ou en développement.",
      );
      return;
    }
    const sw = navigator.serviceWorker;
    let controlled = !!sw.controller;
    let disposed = false;
    let timer: number | undefined;
    const abort = new AbortController();
    const options = { signal: abort.signal };
    const discover = async (manual = false) => {
      const reg = registration.current;
      if (!reg || disposed) return;
      if (reg.waiting) {
        set("waiting");
        if (manual) hide(false);
        return;
      }
      try {
        if (manual) report("Vérification en cours…");
        await reg.update();
        if (manual && !reg.installing && !reg.waiting)
          report("Aucune nouvelle version détectée.");
      } catch {
        if (manual)
          report(
            "Vérification impossible. Vérifiez votre connexion et réessayez.",
          );
      }
    };
    check.current = () => void discover(true);
    sw.addEventListener(
      "controllerchange",
      () => {
        if (!sw.controller) return;
        if (requested.current) {
          location.reload();
          return;
        }
        if (controlled) {
          set("activated");
          hide(false);
          report("");
        }
        controlled = true;
      },
      options,
    );
    sw.register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        if (disposed) return;
        registration.current = reg;
        const watch = () => {
          const worker = reg.installing;
          if (!worker) return;
          const changed = () => {
            if (worker.state === "installed" && sw.controller) {
              set("waiting");
              hide(false);
              report("");
            } else if (worker.state === "redundant" && !reg.waiting) {
              report(
                "Téléchargement interrompu. La version actuelle reste disponible.",
              );
            } else if (worker.state === "activated") report("");
          };
          worker.addEventListener("statechange", changed, options);
          changed();
        };
        reg.addEventListener("updatefound", watch, options);
        watch();
        if (reg.waiting && sw.controller) set("waiting");
        else if (!reg.installing && sw.controller) void discover();
        const refresh = () => {
          if (document.visibilityState === "visible") void discover();
        };
        document.addEventListener("visibilitychange", refresh, options);
        window.addEventListener("online", refresh, options);
        window.addEventListener("pageshow", refresh, options);
        timer = window.setInterval(refresh, 60 * 60 * 1000);
      })
      .catch(() =>
        report(
          "Installation hors ligne impossible. Rechargez la page en ligne.",
        ),
      );
    return () => {
      disposed = true;
      abort.abort();
      clearInterval(timer);
    };
  }, []);
  const apply = () => {
    if (blocked || saving.current || requested.current) {
      report("Terminez l’enregistrement avant la mise à jour.");
      return;
    }
    const worker = registration.current?.waiting;
    if (state === "activated") {
      location.reload();
      return;
    }
    if (!worker) {
      report("La mise à jour se prépare. Réessayez dans quelques instants.");
      return;
    }
    requested.current = true;
    applying(true);
    const retry = () => {
      requested.current = false;
      applying(false);
      report(
        "Activation interrompue. Réessayez ou fermez les autres fenêtres de Memories.",
      );
    };
    try {
      worker.postMessage("ACTIVATE_MEMORIES");
      window.setTimeout(retry, 15000);
    } catch {
      retry();
    }
  };
  const ready = state !== "idle";
  if (!settings && (!ready || hidden || blocked) && !busy) return null;
  return (
    <section
      className={settings ? "panel stack" : "updateNotice"}
      aria-label="Version de Memories"
    >
      {settings && <h2>Memories {__APP_VERSION__}</h2>}
      {ready ? (
        <>
          <div className="row spread">
            <strong aria-live="polite">
              {busy
                ? "Mise à jour en cours…"
                : "Une nouvelle version est disponible."}
            </strong>
            {!settings && !busy && (
              <button aria-label="Plus tard" onClick={() => hide(true)}>
                <X size={18} />
              </button>
            )}
          </div>
          <button
            className="primary"
            disabled={busy || blocked}
            onClick={apply}
          >
            Mettre à jour Memories
          </button>
        </>
      ) : (
        <button className="outline" onClick={() => check.current()}>
          Vérifier les mises à jour
        </button>
      )}
      {message && <small aria-live="polite">{message}</small>}
      {busy && <div className="updateCurtain" aria-hidden="true" />}
    </section>
  );
}
