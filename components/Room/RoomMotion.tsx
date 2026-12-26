"use client";

import { Component, type RefObject } from "react";
import { flushSync } from "react-dom";

const MOVE_MS = 420;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

/**
 * Where every marked part of the room was. The marks: `film`, `panel`, `face:<who>`, `bar-start` and
 * `bar-end` (the two ends of the top bar), and `fade:<name>` for a part that comes and goes.
 */
type Places = Map<string, DOMRect>;

interface RoomMotionProps {
  rootRef: RefObject<HTMLElement | null>;
  /** The film and the faces glide whenever this changes. */
  layout: string;
  panelOpen: boolean;
  /** Computers only: on a phone the places change at once, as they always did. */
  enabled: boolean;
  /** The closed panel has slid out and can leave the page. */
  onPanelGone: () => void;
}

const isOnScreen = (rect: DOMRect) => rect.width > 2 && rect.height > 2;
/** How wide a 16:9 picture is in this box. Film and faces are 16:9, in full screen with black around it. */
const pictureWidth = (rect: DOMRect) => Math.min(rect.width, (rect.height * 16) / 9);
const middle = (rect: DOMRect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

/**
 * Swap, hiding the chat and cameras coming on, as one smooth movement.
 *
 * The page takes its new layout at once. Then every marked part ([data-motion]) starts from where
 * it was and glides over, with `transform` only: the browser moves finished pictures, so nothing is
 * laid out again on the way and the film and the voices never notice. (The panel's height is the one
 * exception.)
 *
 * A class, because only getSnapshotBeforeUpdate can see the old places just before they change.
 */
export default class RoomMotion extends Component<RoomMotionProps, object, Places | null> {
  private running: Animation[] = [];
  private undo: (() => void)[] = [];

  private parts() {
    return Array.from(this.props.rootRef.current?.querySelectorAll<HTMLElement>("[data-motion]") ?? []);
  }

  private stop() {
    this.running.forEach((animation) => animation.cancel());
    this.running = [];
    this.undo.forEach((restore) => restore());
    this.undo = [];
  }

  getSnapshotBeforeUpdate(previous: RoomMotionProps): Places | null {
    if (previous.layout === this.props.layout && previous.panelOpen === this.props.panelOpen) return null;
    const places: Places = new Map();
    for (const part of this.parts()) {
      const rect = part.getBoundingClientRect();
      if (isOnScreen(rect)) places.set(part.dataset.motion!, rect);
    }
    return places;
  }

  componentDidUpdate(_previous: RoomMotionProps, _state: object, before: Places | null) {
    if (!before) return;
    const { rootRef, panelOpen, enabled, onPanelGone } = this.props;
    this.stop();
    const root = rootRef.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!root || !enabled || calm) {
      if (!panelOpen) onPanelGone();
      return;
    }

    const parts = this.parts();
    const panel = parts.find((part) => part.dataset.motion === "panel");
    const panelWas = before.get("panel");
    const rootRect = root.getBoundingClientRect();
    const rtl = getComputedStyle(root).direction === "rtl";
    const outX = (rect: DOMRect) => (rtl ? rootRect.left - rect.right : rootRect.right - rect.left);

    // The closing panel gives its place to the film first, and slides out on top.
    if (panel && !panelOpen && panelWas) {
      Object.assign(panel.style, {
        position: "absolute",
        top: `${panelWas.top - rootRect.top}px`,
        left: `${panel.offsetLeft}px`,
        width: `${panel.offsetWidth}px`,
        height: `${panelWas.height}px`,
      });
      this.undo.push(() => ["position", "top", "left", "width", "height"].forEach((name) => panel.style.removeProperty(name)));
    }
    // Faces travel outside their list, which would cut them off.
    const faces = root.querySelector<HTMLElement>("[data-motion-list]");
    if (faces) {
      faces.style.overflow = "visible";
      this.undo.push(() => faces.style.removeProperty("overflow"));
    }

    const places = parts.map((part) => ({ part, name: part.dataset.motion!, now: part.getBoundingClientRect() }));
    for (const { part, name, now } of places) {
      if (!isOnScreen(now)) continue;
      const was = before.get(name);
      let from: Keyframe | null = null;
      let to: Keyframe = { transform: "none" };
      if (name === "panel") {
        from = { transform: `translateX(${was ? was.left - now.left : outX(now)}px)` };
        if (!panelOpen) to = { transform: `translateX(${outX(now)}px)` };
        // Faces come over it or leave: only the panel itself is laid out on the way, the film is not.
        else if (was && Math.abs(was.height - now.height) > 1) {
          from.height = `${was.height}px`;
          to.height = `${now.height}px`;
        }
      } else if (!was) {
        if (name.startsWith("face:")) from = { transform: "scale(0.9)", opacity: 0 };
        else if (name.startsWith("fade:")) from = { opacity: 0 };
        if (from) to = { transform: "none", opacity: 1 };
      } else if (name.startsWith("fade:")) {
        continue;
      } else if (name === "bar-start" || name === "bar-end") {
        // Buttons come and go in the bar, so it is the edge the group sits against that counts.
        const edge = (name === "bar-start") === rtl ? "right" : "left";
        from = { transform: `translateX(${was[edge] - now[edge]}px)` };
      } else {
        const a = middle(was);
        const b = middle(now);
        // Only pictures change size. A game or a page of text just moves.
        const scale = part.dataset.motionFixed === "true" ? 1 : pictureWidth(was) / pictureWidth(now);
        from = { transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${scale})` };
      }
      if (from) this.running.push(part.animate([from, to], { duration: MOVE_MS, easing: EASE, fill: "both" }));
    }

    const mine = this.running;
    Promise.all(mine.map((animation) => animation.finished)).then(
      () => {
        if (this.running !== mine) return;
        // Out of the page first (flushSync: right now), and only then back to its normal place.
        // The other way round, the closed panel is back in the room for one frame.
        if (!this.props.panelOpen) flushSync(() => this.props.onPanelGone());
        this.stop();
      },
      () => {}, // Interrupted by the next change, which starts from where things are now.
    );
  }

  componentWillUnmount() {
    this.stop();
  }

  render() {
    return null;
  }
}
