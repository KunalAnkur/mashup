"use client";

import { useState } from "react";
import { isMobile } from "react-device-detect";
import { ImSpinner2 } from "react-icons/im";
import { LuFile, LuFolderOpen, LuMusic } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { useFileContext } from "@/context/FileContext";
import { DropHere, PickArt, StaysHereArt, TwoHomesArt } from "@/components/FileShare/FileShareArt";
import { FilePreview } from "@/components/FileShare/FilePreview";
import { CantPlay } from "@/components/FileShare/FileShare";
import { ReadyTile } from "@/components/UI/ReadyStage";
import { filmName } from "@/utils/filePlaylist";
import type { ExtendedFile } from "@/utils/filePersistence";
import { ContentGuide } from "./ContentGuide";
import { AddOrPlay, ContentReady } from "./ContentReady";

interface FileSectionProps {
  /** Chosen here and not yet in the playlist. */
  films: ExtendedFile[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  /** Opens the device's own window. `replace` takes the shown film out first. */
  onPick: (replace: boolean) => void;
  isPicking: boolean;
  isDragging: boolean;
  hasContent: boolean;
  /** Missing where the screen cannot be shared. */
  onShareInstead?: () => void;
  onCommit: (films: ExtendedFile[], selectedId: string, playNow: boolean) => void;
}

/** File Share (/stream), inside a room. */
export const FileSection = ({
  films,
  selectedId,
  onSelect,
  onRemove,
  onPick,
  isPicking,
  isDragging,
  hasContent,
  onShareInstead,
  onCommit,
}: FileSectionProps) => {
  const t = useTranslations("room.content");
  const tStream = useTranslations("stream");
  const tSync = useTranslations("sync");
  const { getThumbnail } = useFileContext();
  const [brokenIds, setBrokenIds] = useState<string[]>([]);
  const selected = films.find((f) => f.id === selectedId) ?? films[0];

  if (!selected) {
    return (
      <ContentGuide
        title={tStream("fileGuideTitle")}
        steps={[
          { label: tStream("choosePick"), picture: <PickArt onPhone={isMobile} /> },
          { label: tStream("fileStepNoUpload"), picture: <StaysHereArt onPhone={isMobile} /> },
          { label: tStream("guideStepWatch"), picture: <TwoHomesArt /> },
        ]}
        action={{
          label: tStream("fileChoose"),
          icon: isPicking ? <ImSpinner2 className="animate-spin text-xl" /> : <LuFolderOpen className="text-xl" />,
          onClick: () => onPick(false),
          busy: isPicking,
        }}
        hint={isMobile ? undefined : t("dropHint")}
        overlay={isDragging ? <DropHere /> : undefined}
      />
    );
  }

  const isBroken = brokenIds.includes(selected.id);
  return (
    <ContentReady
      title={isBroken ? tStream("almostReady") : selected.onlyAudio ? tStream("readyTitleSound") : tSync("linkReadyTitle")}
      tiles={films.map((f) => (
        <ReadyTile
          key={f.id}
          compact
          name={filmName(f.file.name)}
          thumbnail={getThumbnail(f.file)}
          icon={f.onlyAudio ? <LuMusic /> : <LuFile />}
          active={f.id === selected.id}
          onSelect={() => onSelect(f.id)}
          onRemove={() => onRemove(f.id)}
        />
      ))}
      add={{ onClick: () => onPick(false), busy: isPicking }}
      buttons={
        <AddOrPlay
          hasContent={hasContent}
          disabled={isBroken}
          onCommit={(playNow) => onCommit(films.filter((f) => !brokenIds.includes(f.id)), selected.id, playNow)}
        />
      }
    >
      {isBroken ? (
        <CantPlay onChooseAnother={() => onPick(true)} canScreenShare={!!onShareInstead} onShareInstead={onShareInstead} />
      ) : (
        <FilePreview
          key={selected.id}
          film={selected}
          onBroken={() => setBrokenIds((ids) => [...ids, selected.id])}
          onPlayingChange={() => {}}
        />
      )}
      {isDragging && <DropHere />}
    </ContentReady>
  );
};
