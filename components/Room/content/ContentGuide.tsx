"use client";

import { usePictureSteps, type PictureGuideProps } from "@/components/UI/PictureGuide";
import {
  appStreamScreenPrimaryButtonClass,
  roomContentHeadingClass,
  roomContentPictureClass,
  roomContentStepClass,
  roomContentStepNumberClass,
} from "@/components/UI/classTokens";

/**
 * The start of a "watch together" page (PictureGuide), sized for the room's window: beside the
 * picture on a computer, under it with the steps in one row on a phone.
 */
export const ContentGuide = ({ title, steps, action, children, hint, overlay, still }: PictureGuideProps) => {
  const { step, pickStep, hoverHandlers } = usePictureSteps(steps.length, !!action?.busy || !!overlay || !!still);
  const shown = still?.step ?? step;

  return (
    <div
      className="flex min-h-0 flex-1 flex-col-reverse justify-end gap-3.5 overflow-y-auto px-4 pb-6 [scrollbar-width:none] lg:flex-row lg:items-stretch lg:justify-normal lg:gap-8 lg:overflow-hidden lg:p-3.5 lg:ps-8"
      {...hoverHandlers}
    >
      <div
        className={`flex shrink-0 flex-col transition-opacity duration-200 lg:w-[290px] lg:overflow-y-auto lg:[scrollbar-width:none] ${overlay ? "opacity-35" : ""}`}
      >
        <div className="flex flex-col gap-3.5 lg:my-auto lg:gap-6">
          {/* On a phone a `still` picture says it all, and needs the space. */}
          <h2 className={`${roomContentHeadingClass} ${still ? "max-lg:hidden" : ""}`}>{title}</h2>
          <ol className={`${still ? "hidden lg:flex" : "flex"} gap-1.5 lg:flex-col lg:gap-1`}>
            {steps.map(({ label }, index) => {
              const active = index === shown;
              return (
                <li key={index} className="min-w-0 flex-1 lg:flex-none">
                  <button
                    type="button"
                    aria-current={active ? "step" : undefined}
                    onClick={() => {
                      still?.onLeave();
                      pickStep(index);
                    }}
                    className={`${roomContentStepClass} ${active ? "bg-white/[0.075] text-dashText" : "text-dashTextDim hover:text-dashText"}`}
                  >
                    <span className={`${roomContentStepNumberClass} ${active ? "bg-dashText text-dashSurfaceAlt" : "bg-white/[0.075]"}`}>
                      {index + 1}
                    </span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="flex flex-col gap-3">
            {action && (
              <button
                type="button"
                onClick={action.onClick}
                disabled={action.busy}
                className={`${appStreamScreenPrimaryButtonClass} !h-14 w-full !text-base`}
              >
                {action.icon}
                {action.label}
              </button>
            )}
            {children}
            {hint && <p className="text-center text-sm text-dashTextDim max-lg:hidden">{hint}</p>}
          </div>
        </div>
      </div>

      <div className={roomContentPictureClass}>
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
