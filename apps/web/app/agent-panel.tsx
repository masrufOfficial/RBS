"use client";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

const minimum = 260;
const preferred = 320;
const clamp = (width: number, limit: number) =>
  Math.max(minimum, Math.min(limit, width));

export function useAgentPanel() {
  const [open, setOpen] = useState(true);
  const [compact, setCompact] = useState(false);
  const [width, setWidth] = useState(preferred);
  const [limit, setLimit] = useState(560);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const resize = () => {
      setCompact(media.matches);
      setLimit(Math.max(minimum, Math.min(560, window.innerWidth - 634)));
    };
    resize();
    setOpen(
      !media.matches && localStorage.getItem("rbs-agent-visible") !== "false",
    );
    const stored = Number(localStorage.getItem("rbs-agent-width"));
    if (Number.isFinite(stored) && stored >= minimum) setWidth(stored);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  function show(next: boolean) {
    setOpen(next);
    if (!compact) localStorage.setItem("rbs-agent-visible", String(next));
  }
  function size(next: number) {
    const value = clamp(next, limit);
    setWidth(value);
    localStorage.setItem("rbs-agent-width", String(value));
  }
  const visibleWidth = clamp(width, limit);
  return {
    open,
    show,
    compact,
    size,
    width: visibleWidth,
    limit,
    style: { "--agent-width": visibleWidth + "px" } as CSSProperties,
  };
}

export function AgentPanel({
  panel,
  children,
}: {
  panel: ReturnType<typeof useAgentPanel>;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ x: number; width: number } | null>(null);
  useEffect(() => {
    if (panel.compact && panel.open && !dialog.current?.open)
      dialog.current?.showModal();
  }, [panel.compact, panel.open]);
  if (!panel.open) return null;
  if (panel.compact)
    return (
      <dialog
        id="agent-panel"
        ref={dialog}
        className="copilot agent-sheet"
        aria-label="RBS Copilot"
        onCancel={() => panel.show(false)}
      >
        {children}
      </dialog>
    );
  return (
    <aside id="agent-panel" className="copilot" aria-label="RBS Copilot">
      <div
        className="splitter"
        role="separator"
        aria-label="Resize agent panel"
        aria-orientation="vertical"
        tabIndex={0}
        aria-valuemin={minimum}
        aria-valuemax={panel.limit}
        aria-valuenow={panel.width}
        aria-valuetext={panel.width + " pixels"}
        title="Drag to resize, or use the left and right arrow keys"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          drag.current = { x: e.clientX, width: panel.width };
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.focus();
        }}
        onPointerMove={(e) => {
          if (drag.current && e.currentTarget.hasPointerCapture(e.pointerId))
            panel.size(drag.current.width + drag.current.x - e.clientX);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onDoubleClick={() => panel.size(preferred)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 64 : 16;
          const next = (
            {
              ArrowLeft: panel.width + step,
              ArrowRight: panel.width - step,
              Home: minimum,
              End: panel.limit,
            } as Record<string, number>
          )[e.key];
          if (next !== undefined) {
            e.preventDefault();
            panel.size(next);
          }
        }}
      />
      {children}
    </aside>
  );
}
