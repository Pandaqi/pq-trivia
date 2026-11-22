/**
 * "Join live" on a page that already has the quiz.
 *
 * One small card: a code and a name. The camera is a bonus, not a requirement:
 * a browser without `BarcodeDetector` only skips the scan button.
 */

import { h, render, type JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { resolveLanguage, translator } from "../../i18n/dictionary";
import { LIVE_LOCALES } from "../../i18n/liveLocales";
import { UiContext, useT } from "../../renderers/preact/i18n";
import type { Translate } from "../../i18n/types";
import { isRoomCode, normalizeRoomCode } from "../code";

interface DetectedBarcode {
  readonly rawValue: string;
}

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<readonly DetectedBarcode[]>;
}

type BarcodeDetectorConstructor = new (options: {
  readonly formats: readonly string[];
}) => BarcodeDetectorLike;

function detectorConstructor(): BarcodeDetectorConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const found = (
    window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }
  ).BarcodeDetector;
  return found ?? null;
}

/** The camera can scan only when the browser has both halves. */
function canScan(): boolean {
  return (
    detectorConstructor() !== null &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

/** A QR holds the join link. A bare code is fine too. */
export function codeFromScan(text: string): string | null {
  const trimmed = text.trim();
  if (isRoomCode(trimmed)) {
    return normalizeRoomCode(trimmed);
  }
  try {
    const value = new URL(trimmed).searchParams.get("pq-live");
    if (value !== null && isRoomCode(value)) {
      return normalizeRoomCode(value);
    }
  } catch {
    // Not a URL. Try the next shape.
  }
  const match = /(?:pq-live=)([A-HJ-NP-Z2-9]{4})\b/i.exec(trimmed);
  return match?.[1] === undefined ? null : normalizeRoomCode(match[1]);
}

function Scanner({
  onCode,
  onFailure,
}: {
  readonly onCode: (code: string) => void;
  readonly onFailure: () => void;
}): JSX.Element {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<string>(t("liveScanNote"));

  useEffect(() => {
    const Detector = detectorConstructor();
    const element = video.current;
    if (Detector === null || element === null) {
      setStatus(t("liveScanUnsupported"));
      return;
    }
    let live = true;
    let timer: number | null = null;
    let stream: MediaStream | null = null;
    const detector = new Detector({ formats: ["qr_code"] });
    const stop = (): void => {
      live = false;
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
    };
    void navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      })
      .then(async (opened) => {
        if (!live) {
          opened.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = opened;
        element.srcObject = opened;
        await element.play();
        timer = window.setInterval(() => {
          void detector
            .detect(element)
            .then((codes) => {
              for (const code of codes) {
                const found = codeFromScan(code.rawValue);
                if (found !== null && live) {
                  stop();
                  onCode(found);
                  return;
                }
              }
            })
            .catch(() => {
              // A frame without a code is the normal case, not an error.
            });
        }, 250);
      })
      .catch(() => {
        if (live) {
          setStatus(t("liveCameraDenied"));
          onFailure();
        }
      });
    return stop;
  }, []);

  return (
    <div class="pq-join-scan">
      <video ref={video} class="pq-join-camera" muted playsInline />
      <p class="pq-live-hint" role="status">
        {status}
      </p>
    </div>
  );
}

function JoinCard({
  onJoin,
  onClose,
}: {
  readonly onJoin: (code: string, name: string) => void;
  readonly onClose: () => void;
}): JSX.Element {
  const t = useT();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanFailed, setScanFailed] = useState(false);
  const ready = isRoomCode(code) && name.trim().length > 0;

  return (
    <div
      class="pq-join-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t("liveJoinTitle")}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section class="pq-join-card">
        <header class="pq-join-head">
          <h2 class="pq-live-title">{t("liveJoinTitle")}</h2>
          <button
            type="button"
            class="pq-link"
            onClick={onClose}
            aria-label={t("close")}
          >
            {t("close")}
          </button>
        </header>
        <p class="pq-join-note">{t("liveJoinNote")}</p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (ready) {
              onJoin(normalizeRoomCode(code), name.trim());
            }
          }}
        >
          <label class="pq-field">
            <span class="pq-field-label">{t("liveCodeLabel")}</span>
            <input
              class="pq-input pq-join-code"
              type="text"
              inputMode="text"
              maxLength={4}
              autocomplete="off"
              placeholder="ABCD"
              value={code}
              onInput={(event) =>
                setCode(
                  normalizeRoomCode(event.currentTarget.value).slice(0, 4),
                )
              }
            />
            <span class="pq-settings-note">{t("liveCodeHint")}</span>
          </label>
          <label class="pq-field">
            <span class="pq-field-label">{t("liveYourName")}</span>
            <input
              class="pq-input"
              type="text"
              maxLength={24}
              autocomplete="nickname"
              value={name}
              onInput={(event) => setName(event.currentTarget.value)}
            />
          </label>
          <button type="submit" class="pq-primary" disabled={!ready}>
            {t("liveJoin")}
          </button>
        </form>
        {scanning ? (
          <Scanner
            onCode={(found) => {
              setScanning(false);
              setCode(found);
            }}
            onFailure={() => setScanFailed(true)}
          />
        ) : canScan() ? (
          <button
            type="button"
            class="pq-action"
            onClick={() => setScanning(true)}
          >
            {t("liveScan")}
          </button>
        ) : (
          <p class="pq-live-hint">{t("liveScanUnsupported")}</p>
        )}
        {scanFailed ? (
          <p class="pq-issue" role="alert">
            {t("liveCameraDenied")}
          </p>
        ) : null}
      </section>
    </div>
  );
}

export interface MountJoinDialogOptions {
  /** Element the overlay renders into. Give it a fixed, page-covering box. */
  readonly target: Element;
  readonly onJoin: (code: string, name: string) => void;
  readonly onClose: () => void;
  readonly language?: string | null;
}

export interface MountedJoinDialog {
  destroy(): void;
}

/** Mount the card into any element. Caller owns the element. */
export function mountJoinDialog(
  options: MountJoinDialogOptions,
): MountedJoinDialog {
  const language = resolveLanguage(options.language ?? null);
  const liveT = translator(language, LIVE_LOCALES);
  const t: Translate = (key, params) => liveT(key, params);
  render(
    h(
      UiContext.Provider,
      { value: t },
      h(JoinCard, { onJoin: options.onJoin, onClose: options.onClose }),
    ),
    options.target,
  );
  return {
    destroy(): void {
      render(null, options.target);
    },
  };
}
