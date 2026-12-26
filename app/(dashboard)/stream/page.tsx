"use client";

import { FileShare } from "@/components/FileShare/FileShare";
import { useFileContext } from "@/context/FileContext";
import { appScrollbarHideClass, dashPageContentWrapClass } from "@/components/UI/classTokens";

const StreamFilesPage = () => {
  const { isInitialFilesLoaded } = useFileContext();
  return (
    <div className={`${dashPageContentWrapClass} ${appScrollbarHideClass}`}>
      {/* Which screen to show depends on the films this browser remembers: wait for that
          instead of flashing the start screen first. */}
      {isInitialFilesLoaded && <FileShare />}
    </div>
  );
};

export default StreamFilesPage;
