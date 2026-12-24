"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { Modal } from "@/components/UI";
import { ourSpaceArt, ourSpacePhotoUploads } from "@/constants/assets";
import {
  MEMORY_ART,
  ourSpaceErrorType,
  useAddMemoryMutation,
  useDeleteMemoryMutation,
  type AddedMemoryKind,
  type MemoryArt,
  type MemoryPlace,
  type OurSpaceMemory,
} from "@/lib/store/api/ourSpaceApi";
import { showError } from "@/utils/toast";
import { usePhone, hoursText } from "./OurSpaceTogether";
import { ourSpaceFontVars } from "./fonts";
import { firstName, shortDay } from "./format";
import { PHOTO_ACCEPT, useMemoryPhoto } from "./useOurSpacePhoto";
import s from "./ourSpace.module.css";

/** The painting a memory gets when nobody picks one. */
export function defaultArt(kind: AddedMemoryKind, place: MemoryPlace | null): MemoryArt {
  if (kind === "film_night") return place === "home" ? "couch" : "cinema";
  return kind === "day_together" ? "visit" : "memory";
}

/** What a memory shows in its frame: the photo, the painting it was given, or the old default. */
export function memoryPicture(m: OurSpaceMemory): string {
  if (m.photo_thumb_url || m.photo_url) return (m.photo_thumb_url || m.photo_url)!;
  if (m.art_key) return ourSpaceArt[m.art_key];
  return m.kind === "game_night" ? ourSpaceArt.ticket : ourSpaceArt.memory;
}

/** "Sat, Jan 3" for a "YYYY-MM-DD". */
export const memoryDay = (day: string, locale: string) => shortDay(`${day}T12:00:00Z`, locale);

/** The viewer's own calendar day, "YYYY-MM-DD". */
function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Ic({ size = 17, children, className = "" }: { size?: number; children: ReactNode; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}
export const PICTURE_ICON = (
  <>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="2" />
    <path d="M21 16l-5-5-9 9" />
  </>
);
const CAMERA = (
  <>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </>
);
const CALENDAR = (
  <>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </>
);
const CHECK = <path d="M5 12.5l4.5 4.5L19 7.5" />;
const CLOSE = <path d="M6 6l12 12M18 6L6 18" />;

/** The "Added by you" / "Added by Maya" tag on a polaroid. */
export function AddedTag({ label }: { label: string }) {
  return (
    <span className={s.amTag}>
      <Ic size={11}>{PICTURE_ICON}</Ic>
      <span className="min-w-0 truncate">{label}</span>
    </span>
  );
}

const KINDS: { kind: AddedMemoryKind; emoji: string }[] = [
  { kind: "day_together", emoji: "🌅" },
  { kind: "film_night", emoji: "🎟️" },
  { kind: "other", emoji: "✨" },
];
const PLACES: { place: MemoryPlace; emoji: string }[] = [
  { place: "cinema", emoji: "🍿" },
  { place: "home", emoji: "🛋️" },
];

/**
 * "Add a memory": a day together, a film night away from Movmash, or anything else. The polaroid
 * on the left fills in as you type. A window on desktop, a sheet from the bottom on phone.
 */
export default function AddMemoryWindow({
  open,
  onClose,
  onSaved,
  partnerName,
  totalSeconds,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (memory: OurSpaceMemory) => void;
  partnerName: string;
  totalSeconds: number;
}) {
  const t = useTranslations("ourSpace.memories");
  return (
    <Modal
      open={open}
      onClose={onClose}
      ariaLabel={t("addMemory")}
      overlayClassName="!bg-[rgba(6,4,9,.74)] !backdrop-blur-[5px] max-sm:!items-end max-sm:!p-0"
      panelClassName={`${ourSpaceFontVars} sm:max-w-[900px] max-sm:!max-w-none`}
    >
      {open ? <AddMemoryForm onClose={onClose} onSaved={onSaved} partnerName={partnerName} totalSeconds={totalSeconds} /> : null}
    </Modal>
  );
}

function AddMemoryForm({
  onClose,
  onSaved,
  partnerName,
  totalSeconds,
}: {
  onClose: () => void;
  onSaved: (memory: OurSpaceMemory) => void;
  partnerName: string;
  totalSeconds: number;
}) {
  const t = useTranslations("ourSpace.memories");
  const tSet = useTranslations("ourSpace.settings");
  const tErr = useTranslations("ourSpace.errors");
  const locale = useLocale();
  const phone = usePhone();
  const [add, { isLoading }] = useAddMemoryMutation();
  const { photo, choose, clear } = useMemoryPhoto();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  const today = localToday();
  const [kind, setKind] = useState<AddedMemoryKind>("day_together");
  const [title, setTitle] = useState("");
  const [day, setDay] = useState(today);
  const [place, setPlace] = useState<MemoryPlace | null>(null);
  // null = the kind's own painting; a tap on a swatch keeps that one.
  const [picked, setPicked] = useState<MemoryArt | null>(null);
  const art = picked ?? defaultArt(kind, place);
  const name = firstName(partnerName);

  // A photo that could not be used: say so and go back to the paintings.
  useEffect(() => {
    if (!photo?.error) return;
    if (photo.error === "invalid") showError(tSet("failedTitle"), t("photoFailed"));
    else if (photo.error === "tooMany") showError(tSet("tooMany"));
    else showError(tErr("generic"));
    clear();
  }, [photo?.error, clear, t, tSet, tErr]);

  const blocked = !title.trim() || Boolean(photo?.busy) || isLoading;

  const save = async () => {
    if (blocked) return;
    try {
      const memory = await add({
        kind,
        title: title.trim(),
        happened_on: day,
        art_key: photo?.uploadId ? null : art,
        photo_upload_id: photo?.uploadId ?? null,
        place: kind === "film_night" ? place : null,
      }).unwrap();
      onSaved(memory);
      clear();
    } catch (e) {
      const type = ourSpaceErrorType(e);
      showError(type === "DATE_IN_FUTURE" ? t("errFuture") : type === "NETWORK" ? tErr("network") : tErr("generic"));
    }
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) choose(file);
  };

  const kindWords: Record<AddedMemoryKind, { label: string; sub: string; placeholder: string }> = {
    day_together: { label: t("kindDay"), sub: t("kindDaySub"), placeholder: t("placeholderDay") },
    film_night: { label: t("kindFilm"), sub: t("kindFilmSub"), placeholder: t("placeholderFilm") },
    other: { label: t("kindOther"), sub: t("kindOtherSub"), placeholder: t("placeholderOther") },
  };
  const picture = photo ? photo.preview : ourSpaceArt[art];

  // ── The polaroid, live ──
  const preview = (
    <div style={{ width: phone ? 190 : 290 }}>
      <div className={`${s.polaroid} !w-auto`} style={{ transform: "rotate(-2.5deg)" }}>
        <span className={s.amTape} aria-hidden="true" />
        <div
          className="relative overflow-hidden rounded-[2px] bg-[#2a1424] bg-cover bg-center"
          style={{ height: phone ? 140 : 230, backgroundImage: `url(${picture})` }}
        >
          <AddedTag label={t("addedByYou")} />
          {photo?.busy ? (
            <span className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className={s.spinner} />
            </span>
          ) : null}
        </div>
        <div style={{ padding: "9px 4px 12px" }}>
          <div
            dir="auto"
            className={`${s.hand} break-words leading-none ${title.trim() ? "" : "text-[#8f8994]"}`}
            style={{ fontSize: phone ? 21 : 30 }}
          >
            {title.trim() || kindWords[kind].label}
          </div>
          <div className="mt-[3px] text-[11px] text-[#7a6f80]">
            {memoryDay(day, locale)} · {t("addedByYouLine")}
          </div>
        </div>
      </div>
    </div>
  );

  const kinds = (
    <div role="radiogroup" aria-label={t("whatWasIt")} className="flex gap-2.5">
      {KINDS.map((k) => (
        <button
          key={k.kind}
          type="button"
          role="radio"
          aria-checked={kind === k.kind}
          className={`${s.amTsel} ${kind === k.kind ? s.amTselOn : ""}`}
          style={phone ? { padding: "10px 6px 9px", fontSize: 13 } : undefined}
          onClick={() => setKind(k.kind)}
        >
          <span className="e" aria-hidden="true">
            {k.emoji}
          </span>
          {kindWords[k.kind].label}
          {phone ? null : <small>{kindWords[k.kind].sub}</small>}
        </button>
      ))}
    </div>
  );

  const nameField = (
    <div className="flex flex-col gap-2">
      <label className={s.amLab} htmlFor="am-name">
        {kind === "film_night" ? t("whichFilm") : t("giveName")}
      </label>
      <input
        id="am-name"
        className={s.amFld}
        value={title}
        maxLength={120}
        dir="auto"
        autoComplete="off"
        placeholder={kindWords[kind].placeholder}
        onChange={(e) => setTitle(e.target.value)}
      />
    </div>
  );

  const filmExtras =
    kind === "film_night" ? (
      <>
        <div role="radiogroup" aria-label={t("whichFilm")} className="flex flex-wrap gap-2">
          {PLACES.map((p) => (
            <button
              key={p.place}
              type="button"
              role="radio"
              aria-checked={place === p.place}
              className={`${s.amChip} ${place === p.place ? s.amChipOn : ""}`}
              onClick={() => setPlace(place === p.place ? null : p.place)}
            >
              <span aria-hidden="true">{p.emoji}</span>
              {p.place === "cinema" ? t("atCinema") : t("atHome")}
            </button>
          ))}
        </div>
        <div className={s.amTip}>
          <span aria-hidden="true">💡</span>
          <span>
            {totalSeconds >= 3600
              ? t("filmTip", { time: hoursText(locale, totalSeconds) })
              : t("filmTipNoHours")}
          </span>
        </div>
      </>
    ) : null;

  const whenField = (
    <div className="flex flex-col gap-2">
      <span className={s.amLab} id="am-when">
        {t("when")}
      </span>
      <label className={`${s.amFld} cursor-pointer`}>
        <Ic className="text-[#f9a8d4]">{CALENDAR}</Ic>
        {memoryDay(day, locale)}
        <span className="ms-auto text-[13px] text-[#8f8994]">{t("change")}</span>
        <input
          ref={dateRef}
          type="date"
          aria-labelledby="am-when"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          value={day}
          min="1900-01-01"
          max={today}
          onClick={() => {
            try {
              dateRef.current?.showPicker?.();
            } catch {
              // Older browsers open it on their own.
            }
          }}
          onChange={(e) => {
            const v = e.target.value;
            if (v && v <= today) setDay(v);
          }}
        />
      </label>
    </div>
  );

  const fileInputs = ourSpacePhotoUploads ? (
    <>
      <input ref={fileRef} type="file" accept={PHOTO_ACCEPT} className="hidden" onChange={onFile} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
    </>
  ) : null;

  // A photo is on: its swatch, its name and Change.
  const photoRow = photo ? (
    <div className="flex flex-col gap-2.5">
      <span className={s.amLab}>{t("photo")}</span>
      <div className="flex items-center gap-2.5">
        <span className={`${s.amSw} ${s.amSwOn} cursor-default`} style={{ backgroundImage: `url(${photo.preview})` }} />
        <div className="min-w-0 flex-1">
          <div dir="auto" className="truncate text-[14px] font-bold">
            {photo.file.name}
          </div>
          <div className="text-[12px] text-[#8f8994]">{photo.busy ? t("uploading") : t("yourPhoto")}</div>
        </div>
        <button type="button" className={`${s.pill} !h-10`} onClick={() => fileRef.current?.click()}>
          {t("changePhoto")}
        </button>
      </div>
    </div>
  ) : null;

  const picturePicker = photoRow ?? (
    <div className="flex flex-col gap-2.5">
      <span className={s.amLab} id="am-pic">
        {t("picture")} <span className="font-medium text-[#8f8994]">· {ourSpacePhotoUploads ? t("pictureHint") : t("pictureHintArt")}</span>
      </span>
      <div role="radiogroup" aria-labelledby="am-pic" className="flex flex-wrap gap-2.5">
        {MEMORY_ART.map((key, i) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={art === key}
            aria-label={t("painting", { n: i + 1 })}
            className={`${s.amSw} ${art === key ? s.amSwOn : ""}`}
            style={{ backgroundImage: `url(${ourSpaceArt[key]})` }}
            onClick={() => setPicked(key)}
          />
        ))}
      </div>
      {ourSpacePhotoUploads && !phone ? (
        <div className="flex gap-2.5">
          <button type="button" className={s.amPhOpt} onClick={() => fileRef.current?.click()}>
            <Ic>{PICTURE_ICON}</Ic>
            {t("addPhoto")}
          </button>
        </div>
      ) : null}
    </div>
  );

  const saveButton = (
    <button type="submit" className={`${s.cta} !h-[54px] w-full !text-base`} disabled={blocked}>
      {isLoading ? <span className={s.spinner} /> : <Ic>{CHECK}</Ic>}
      {t("save")}
    </button>
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    save();
  };

  if (phone) {
    return (
      <form className={s.amSheet} onSubmit={submit}>
        {fileInputs}
        <span className="mx-auto mb-1 mt-2.5 h-[5px] w-10 shrink-0 rounded-[3px] bg-white/20" aria-hidden="true" />
        <div className="flex items-center justify-between px-[18px] pt-1.5">
          <h2 className={`${s.serif} m-0 text-2xl font-bold`}>{t("addMemory")}</h2>
          <button
            type="button"
            aria-label={t("close")}
            className="flex h-9 w-9 items-center justify-center rounded-full border-0 bg-white/[0.06] text-[#b7b2ba]"
            onClick={onClose}
          >
            <Ic size={15}>{CLOSE}</Ic>
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-[18px] pb-2 pt-3">
          <div className={`${s.amStage} shrink-0`} style={{ padding: "26px 0 16px" }}>
            {preview}
          </div>
          {kinds}
          {nameField}
          {filmExtras}
          {whenField}
          {photoRow || !ourSpacePhotoUploads ? (
            picturePicker
          ) : (
            <div className="flex gap-2.5">
              <button type="button" className={s.amPhOpt} onClick={() => cameraRef.current?.click()}>
                <Ic>{CAMERA}</Ic>
                {t("takePhoto")}
              </button>
              <button type="button" className={`${s.amPhOpt} ${s.amPhOptSolid}`} onClick={() => fileRef.current?.click()}>
                <Ic>{PICTURE_ICON}</Ic>
                {t("library")}
              </button>
            </div>
          )}
        </div>
        <div
          className="shrink-0 px-[18px] pt-3"
          style={{
            paddingBottom: "calc(22px + env(safe-area-inset-bottom))",
            background: "linear-gradient(180deg, transparent, #151219 30%)",
          }}
        >
          {saveButton}
        </div>
      </form>
    );
  }

  return (
    <form className={`${s.amWin} max-lg:!grid-cols-1`} onSubmit={submit}>
      {fileInputs}
      <div className={s.amStage} style={{ padding: "40px 20px 30px" }}>
        {preview}
        <div className={s.amLive}>
          <i />
          {t("preview")}
        </div>
      </div>
      <div className="flex flex-col gap-[18px]" style={{ padding: "14px 10px 10px 0" }}>
        <div className="flex items-center justify-between">
          <h2 className={`${s.serif} m-0 text-[28px] font-bold`}>{t("addMemory")}</h2>
          <button
            type="button"
            aria-label={t("close")}
            className="flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-full border-0 bg-white/[0.06] text-[#b7b2ba]"
            onClick={onClose}
          >
            <Ic size={16}>{CLOSE}</Ic>
          </button>
        </div>
        <div className="flex flex-col gap-2">
          <span className={s.amLab}>{t("whatWasIt")}</span>
          {kinds}
        </div>
        {nameField}
        {filmExtras}
        {whenField}
        {picturePicker}
        <div className="mt-auto flex flex-col gap-2.5">
          {saveButton}
          <div className="text-center text-[12px] text-[#8f8994]">{t("footer", { name })}</div>
        </div>
      </div>
    </form>
  );
}

/** "Added to your memories · Maya can see it", with Undo for a few seconds. */
export function AddedToast({ memory, partnerName, onDone }: { memory: OurSpaceMemory; partnerName: string; onDone: () => void }) {
  const t = useTranslations("ourSpace.memories");
  const tErr = useTranslations("ourSpace.errors");
  const [remove, { isLoading }] = useDeleteMemoryMutation();
  useEffect(() => {
    const id = window.setTimeout(onDone, 6000);
    return () => window.clearTimeout(id);
  }, [memory.id, onDone]);

  // On <body>: the page sits in its own layer (z-10), under any open window, so a toast inside it
  // would be hidden behind Memories · See all when a memory is added from there.
  return createPortal(
    <div className={`${s.amToast} ${ourSpaceFontVars}`} role="status">
      <Ic className="text-[#16a34a]">{CHECK}</Ic>
      <span className="min-w-0">{t("saved", { name: firstName(partnerName) })}</span>
      <button
        type="button"
        disabled={isLoading}
        onClick={async () => {
          try {
            await remove(memory.id).unwrap();
            onDone();
          } catch {
            showError(tErr("generic"));
          }
        }}
      >
        {t("undo")}
      </button>
    </div>,
    document.body
  );
}
