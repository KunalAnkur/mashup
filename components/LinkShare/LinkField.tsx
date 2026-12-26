"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { LuClipboardPaste, LuLink, LuX } from "react-icons/lu";
import { Input } from "@/components/UI";
import { useTranslations } from "@/i18n/I18nProvider";
import { canPlayUrl, findUrl } from "@/types/ModalTypes/urlUtils";
import { appStreamScreenPrimaryButtonClass } from "@/components/UI/classTokens";

type Problem = "linkCantPlay" | "linkNotALink" | "linkNothingCopied" | "linkPasteBlocked";

interface LinkFieldProps {
  onAdd: (url: string) => void;
  /** True while the field holds something that cannot be played. */
  onWrongLink?: (wrong: boolean) => void;
  /** Ready for typing at once. Not on a phone: the keyboard would cover the page. */
  autoFocus?: boolean;
}

/**
 * One tap on "Paste" is enough: a link that plays is added straight away. Ctrl+V works anywhere
 * on the page while the field is on screen, and typing a link by hand works too.
 */
export const LinkField = ({ onAdd, onWrongLink, autoFocus = false }: LinkFieldProps) => {
  const t = useTranslations("sync");
  const tStream = useTranslations("stream");
  const messageId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);

  const change = useCallback(
    (next: string, nextProblem: Problem | null = null) => {
      setValue(next);
      setProblem(nextProblem);
      onWrongLink?.(nextProblem === "linkCantPlay" || nextProblem === "linkNotALink");
    },
    [onWrongLink]
  );

  const submit = useCallback(
    (text: string) => {
      const url = findUrl(text);
      if (url && canPlayUrl(url)) {
        change("");
        onAdd(url);
      } else {
        change((url ?? text.trim()).slice(0, 300), url ? "linkCantPlay" : "linkNotALink");
      }
    },
    [change, onAdd]
  );

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData("text") ?? "";
      const inField = event.target === inputRef.current;
      const elsewhere = event.target instanceof HTMLElement && !!event.target.closest("input, textarea, [contenteditable]");
      // Someone fixing a link by hand pastes a piece of it: leave that to the field.
      if (!text.trim() || (inField ? !!value && !problem : elsewhere)) return;
      event.preventDefault();
      submit(text);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [submit, value, problem]);

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) submit(text);
      else change("", "linkNothingCopied");
    } catch {
      // Refused, or an old browser without it: the field still takes a normal paste.
      change("", "linkPasteBlocked");
      inputRef.current?.focus();
    }
  };

  const isWrong = problem === "linkCantPlay" || problem === "linkNotALink";

  return (
    <form
      className="flex w-full flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) submit(value);
      }}
    >
      <div
        className={`flex h-14 items-center gap-2.5 rounded-dashMd bg-dashSurfaceAlt pe-1.5 ps-4 outline outline-2 -outline-offset-2 transition-[outline-color] duration-200 ${
          isWrong ? "outline-rose-400" : "outline-white/10 focus-within:outline-pink-600"
        }`}
      >
        <LuLink className="shrink-0 text-lg text-dashTextMute" />
        <Input
          variant="raw"
          ref={inputRef}
          type="text"
          inputMode="url"
          enterKeyHint="go"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          dir={value ? "ltr" : undefined}
          aria-label={t("linkField")}
          aria-invalid={isWrong}
          aria-describedby={problem ? messageId : undefined}
          placeholder={t("linkField")}
          value={value}
          onChange={(event) => change(event.target.value)}
          className="h-full w-full min-w-0 text-base font-medium text-dashText placeholder:text-dashTextMute"
        />
        {isWrong ? (
          <button
            type="button"
            onClick={() => {
              change("");
              inputRef.current?.focus();
            }}
            aria-label={t("linkClear")}
            className="flex h-11 w-11 shrink-0 items-center justify-center text-lg text-dashTextDim transition-colors hover:text-dashText"
          >
            <LuX />
          </button>
        ) : (
          <button
            type={value ? "submit" : "button"}
            onClick={value ? undefined : pasteFromClipboard}
            className={`${appStreamScreenPrimaryButtonClass} shrink-0 !px-4`}
          >
            {!value && <LuClipboardPaste className="text-base" />}
            {value ? tStream("fileAdd") : t("linkPaste")}
          </button>
        )}
      </div>
      <p id={messageId} role="status" className={`text-sm ${isWrong ? "text-rose-300" : "text-dashTextDim"} ${problem ? "" : "sr-only"}`}>
        {problem && t(problem)}
      </p>
    </form>
  );
};
