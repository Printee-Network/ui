"use client";

import { useRef, useState } from "react";
import { cn } from "./utils";

/** Rettangolo in frazioni (0..1) della foto; x0 < x1, y0 < y1. */
type Rettangolo = { x0: number; y0: number; x1: number; y1: number };

/** Il minimo che l'anteprima legge del posizionamento: centro e larghezza in frazioni della foto, gradi. */
type PosizionamentoBase = { cx: number; cy: number; larghezza: number; rotazione: number };

type Props<P extends PosizionamentoBase> = {
  /**
   * URL con cui il browser mostra la foto e le sue dimensioni vere in pixel (dal servizio o dal file).
   * `urlDiRiserva` si prova se l'URL diretto non si carica (hotlink bloccato, http su pagina https).
   */
  foto: { url: string; urlDiRiserva?: string; larghezza: number; altezza: number };
  area: { rettangolo: Rettangolo; poligono?: Array<{ x: number; y: number }> | null } | null;
  /** Il raster che si manderà al servizio: stesse proporzioni del mockup. */
  logoUrl: string | null;
  posizionamento: P | null;
  /** Il genitore applica i limiti e rimanda il valore. */
  onChange: (posizionamento: P) => void;
  /** Altezza massima dell'anteprima (lunghezza CSS). */
  altezzaMax?: string;
  /** Bordo e sfondo della foto, nei colori dell'app. */
  className?: string;
};

/** La foto: prima l'URL diretto, poi quello di riserva. Si riparte da capo a ogni foto nuova. */
function FotoProdotto({ url, urlDiRiserva }: { url: string; urlDiRiserva?: string }) {
  const [inRiserva, setInRiserva] = useState(false);
  return (
    <img
      key={url}
      src={inRiserva && urlDiRiserva ? urlDiRiserva : url}
      alt="Foto del prodotto"
      draggable={false}
      onError={() => setInRiserva(true)}
      className="absolute inset-0 h-full w-full"
    />
  );
}

type Trascinamento<P> = { clientX: number; clientY: number; partenza: P };

/**
 * Anteprima del mockup in CSS, senza canvas: il contenitore ha esattamente le proporzioni della foto,
 * quindi le percentuali sono frazioni della foto — le stesse che il servizio usa per comporre il
 * mockup. Trascinare il logo significa sommare Δ/dimensioni del contenitore al centro.
 *
 * È generico sul posizionamento: chi lo usa passa il suo tipo (ad esempio quello di una libreria di geometria) e lo
 * riceve uguale in `onChange`, con i soli campi del centro cambiati.
 */
export function AnteprimaMockup<P extends PosizionamentoBase>({
  foto,
  area,
  logoUrl,
  posizionamento,
  onChange,
  altezzaMax = "70vh",
  className,
}: Props<P>) {
  const box = useRef<HTMLDivElement>(null);
  const trascinamento = useRef<Trascinamento<P> | null>(null);

  const inizia = (e: React.PointerEvent<HTMLImageElement>) => {
    if (!posizionamento) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    trascinamento.current = { clientX: e.clientX, clientY: e.clientY, partenza: posizionamento };
  };

  const muovi = (e: React.PointerEvent<HTMLImageElement>) => {
    const t = trascinamento.current;
    const contenitore = box.current;
    if (!t || !contenitore) return;
    onChange({
      ...t.partenza,
      cx: t.partenza.cx + (e.clientX - t.clientX) / contenitore.clientWidth,
      cy: t.partenza.cy + (e.clientY - t.clientY) / contenitore.clientHeight,
    });
  };

  const termina = () => {
    trascinamento.current = null;
  };

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div
        ref={box}
        className={cn("relative select-none overflow-hidden rounded-lg border border-border bg-muted/30", className)}
        style={{
          aspectRatio: `${foto.larghezza} / ${foto.altezza}`,
          width: `min(100%, calc(${altezzaMax} * ${foto.larghezza / foto.altezza}))`,
        }}
      >
        {/* La `key` fa ripartire la foto di riserva da capo a ogni foto nuova. */}
        <FotoProdotto key={foto.url} url={foto.url} urlDiRiserva={foto.urlDiRiserva} />

        {area && (
          <svg
            viewBox="0 0 1 1"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden
          >
            {area.poligono
              ? (
                <polygon
                  points={area.poligono.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill="rgba(14,165,233,0.08)"
                  stroke="rgb(14,165,233)"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  vectorEffect="non-scaling-stroke"
                />
              )
              : (
                <rect
                  x={area.rettangolo.x0}
                  y={area.rettangolo.y0}
                  width={area.rettangolo.x1 - area.rettangolo.x0}
                  height={area.rettangolo.y1 - area.rettangolo.y0}
                  fill="rgba(14,165,233,0.08)"
                  stroke="rgb(14,165,233)"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}
          </svg>
        )}

        {logoUrl && posizionamento && (
          <img
            src={logoUrl}
            alt="Logo"
            draggable={false}
            onPointerDown={inizia}
            onPointerMove={muovi}
            onPointerUp={termina}
            onPointerCancel={termina}
            className="absolute cursor-grab touch-none active:cursor-grabbing"
            style={{
              left: `${posizionamento.cx * 100}%`,
              top: `${posizionamento.cy * 100}%`,
              width: `${posizionamento.larghezza * 100}%`,
              height: "auto",
              transform: `translate(-50%, -50%) rotate(${posizionamento.rotazione}deg)`,
              transformOrigin: "center",
            }}
          />
        )}
      </div>
    </div>
  );
}
