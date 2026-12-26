"use client";

import { useEffect, useState } from "react";
import {
  appStreamScreenNumberClass,
  appStreamScreenPrimaryButtonClass,
  appStreamScreenTitleClass,
} from "./classTokens";

/** How long each picture stays before the next one, until the person picks a step themselves. */
const STEP_MS = 3500;

/** Which step's picture shows: plays by itself until somebody picks a step, waits under the mouse. */
export const usePictureSteps = (count: number, held: boolean) => {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const paused = !playing || hovered || held;

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setStep((current) => (current + 1) % count), STEP_MS);
    return () => clearTimeout(timer);
  }, [step, paused, count]);

  const pickStep = (index: number) => {
    setPlaying(false);
    setStep(index);
  };
  const hoverHandlers = { onMouseEnter: () => setHovered(true), onMouseLeave: () => setHovered(false) };
  return { step, pickStep, hoverHandlers };
};

export interface PictureGuideProps {
  title: string;
  steps: { label: string; picture: React.ReactNode }[];
  /** The one big button. A page that needs something else there (a field) passes it as children. */
  action?: { label: string; icon: React.ReactNode; onClick: () => void; busy: boolean };
  children?: React.ReactNode;
  /** One quiet line under the button. */
  hint?: React.ReactNode;
  /** Covers the picture (a file being dragged over the page). The steps step back meanwhile. */
  overlay?: React.ReactNode;
  /** Stops on one step and shows its own picture there, until the person taps a step. */
  still?: { step: number; picture: React.ReactNode; onLeave: () => void };
}

/**
 * The start of a "watch together" page (/stream, /stream/screen, /sync): short steps on one side and
 * one big picture that plays them on the other.
 */
export const PictureGuide = ({ title, steps, action, children, hint, overlay, still }: PictureGuideProps) => {
  const { step, pickStep, hoverHandlers } = usePictureSteps(steps.length, !!action?.busy || !!overlay || !!still);
  const shown = still?.step ?? step;

  return (
    <div
      className="flex w-full max-w-[640px] flex-col-reverse gap-4 lg:max-w-[1180px] lg:flex-row lg:items-center lg:gap-8 xl:gap-12"
      {...hoverHandlers}
    >
      <div
        className={`flex flex-col gap-4 transition-opacity duration-200 lg:w-[300px] lg:shrink-0 lg:gap-8 xl:w-[340px] ${overlay ? "opacity-35" : ""}`}
      >
        <h1 className={appStreamScreenTitleClass}>{title}</h1>
        <ol className="flex flex-col gap-1">
          {steps.map(({ label }, index) => {
            const active = index === shown;
            return (
              <li key={index}>
                <button
                  type="button"
                  aria-current={active ? "step" : undefined}
                  onClick={() => {
                    still?.onLeave();
                    pickStep(index);
                  }}
                  className={`flex w-full items-center gap-4 rounded-dashMd px-4 py-3 text-start text-base font-semibold transition-colors duration-300 lg:py-5 lg:text-lg ${
                    active ? "bg-dashSurfaceAlt text-dashText" : "text-dashTextDim hover:text-dashText"
                  }`}
                >
                  <span
                    className={`${appStreamScreenNumberClass} ${
                      active ? "bg-dashText text-dashSurfaceAlt" : "bg-dashSurfaceAlt text-dashTextDim"
                    }`}
                  >
                    {index + 1}
                  </span>
                  {label}
                </button>
              </li>
            );
          })}
        </ol>
        {/* No box of its own on a phone, so the button (or field) can stick to the bottom of the screen. */}
        <div className="contents lg:flex lg:flex-col lg:gap-3">
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              disabled={action.busy}
              className={`${appStreamScreenPrimaryButtonClass} sticky bottom-2 z-10 !h-14 w-full !text-base lg:static`}
            >
              {action.icon}
              {action.label}
            </button>
          )}
          {children}
          {hint && <p className="text-center text-sm text-dashTextDim">{hint}</p>}
        </div>
      </div>

      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-dashLg bg-dashSurfaceAlt lg:aspect-square lg:max-h-[min(640px,calc(100dvh-96px))] lg:min-w-0 lg:flex-1">
        {steps.map(({ picture }, index) => (
          <div
            key={index}
            aria-hidden
            className={`absolute inset-0 transition-opacity duration-500 [container-type:inline-size] motion-reduce:transition-none ${
              index === step && !still ? "opacity-100" : "opacity-0"
            }`}
          >
            {picture}
          </div>
        ))}
        {still && <div className="absolute inset-0 animate-fade-in">{still.picture}</div>}
        {overlay}
      </div>
    </div>
  );
};
