import { useEffect, type RefObject } from "react";

export function useSwipeToDismiss(ref: RefObject<HTMLDialogElement>, open: boolean) {
  useEffect(() => {
    const panel = ref.current;
    if (!panel || !open) return;

    let start: { x: number; y: number; time: number } | null = null;
    let distance = 0;
    let animation: Animation | undefined;

    const reset = () => {
      start = null;
      distance = 0;
      panel.style.removeProperty("translate");
    };

    const begin = (event: TouchEvent) => {
      if (event.touches.length !== 1) return reset();
      if (animation?.playState === "running" || window.matchMedia("(min-width: 640px)").matches) return;
      const target = event.target;
      if (!(target instanceof Element) || target === panel) return;
      // The sticky heading is always draggable. Elsewhere, let the content scroll first.
      if (panel.scrollTop > 0 && !target.closest(".drawer-heading")) return;
      const touch = event.touches[0];
      start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp };
    };

    const move = (event: TouchEvent) => {
      if (!start) return;
      const touch = event.touches[0];
      const dy = touch.clientY - start.y;
      if (!distance && (dy <= 0 || Math.abs(touch.clientX - start.x) > dy)) return reset();
      if (!event.cancelable) return reset();
      event.preventDefault();
      distance = Math.max(0, dy);
      panel.style.translate = `0 ${distance}px`;
    };

    const end = (event: TouchEvent) => {
      if (!start || !distance) return reset();
      const elapsed = event.timeStamp - start.time;
      const dismiss = distance >= 90 || (distance >= 40 && distance > elapsed * 0.6);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      animation = panel.animate(
        [{ translate: panel.style.translate }, { translate: dismiss ? "0 100%" : "0 0" }],
        { duration: reduced ? 0 : 160, easing: "ease-out", fill: "forwards" },
      );
      reset();
      animation.onfinish = () => {
        if (dismiss && panel.open) panel.close();
        animation?.cancel();
      };
    };

    panel.addEventListener("touchstart", begin, { passive: true });
    panel.addEventListener("touchmove", move, { passive: false });
    panel.addEventListener("touchend", end);
    panel.addEventListener("touchcancel", reset);
    return () => {
      panel.removeEventListener("touchstart", begin);
      panel.removeEventListener("touchmove", move);
      panel.removeEventListener("touchend", end);
      panel.removeEventListener("touchcancel", reset);
      animation?.cancel();
      reset();
    };
  }, [ref, open]);
}
