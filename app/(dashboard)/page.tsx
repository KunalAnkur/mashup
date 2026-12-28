import { SourceSelection } from "@/components";
import { DiscoverCarousel } from "@/components/Discover/DiscoverCarousel";
import GamesPreviewSection from "@/components/Onboard/GamesPreviewSection";
import { TwoHomesCard } from "@/components/Onboard/TwoHomesCard";
import { fetchDiscoverFeed } from "@/lib/discover/feed";
import { homeFirstRowsClass, homeFirstScreenClass, homeRestClass } from "@/components/UI/classTokens";

/**
 * A server component, so the carousel's feed is fetched once every five minutes for
 * everybody rather than once per browser. Everything it renders is still a client
 * component; only the fetch moved.
 */
const Page = async () => {
  const slides = await fetchDiscoverFeed();

  return (
    <>
      <div className={homeFirstScreenClass}>
        <DiscoverCarousel slides={slides} />
        <div className={homeFirstRowsClass}>
          <SourceSelection />
          <GamesPreviewSection />
        </div>
      </div>
      <div className={homeRestClass}>
        <TwoHomesCard />
      </div>
    </>
  );
};

export default Page;
