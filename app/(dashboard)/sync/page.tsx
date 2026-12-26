import { LinkShare } from "@/components/LinkShare/LinkShare";
import { appScrollbarHideClass, dashPageContentWrapClass } from "@/components/UI/classTokens";

const SyncPage = () => (
  <div className={`${dashPageContentWrapClass} ${appScrollbarHideClass}`}>
    <div className="flex min-h-full w-full flex-col">
      <LinkShare />
    </div>
  </div>
);

export default SyncPage;
