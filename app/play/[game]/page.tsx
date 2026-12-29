import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogEntry, listPracticeGameIds } from "@movmash/arcade-client";
import { isListedGame } from "@/components/Games/hiddenGames";
import PlayAlone from "@/components/Play/PlayAlone";

type Props = { params: Promise<{ game: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return listPracticeGameIds().filter(isListedGame).map((game) => ({ game }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game } = await params;
  const entry = getCatalogEntry(game);
  if (!entry) return {};
  const title = `Play ${entry.title}`;
  return {
    title,
    description: entry.description,
    // The page about the game, in every language, is on movmash.com. This one is only the game.
    alternates: { canonical: `https://movmash.com/games/${game}` },
    openGraph: { title, description: entry.description, type: "website", images: [`https://movmash.com/assets/games/${game}-social.jpg`] },
    twitter: { card: "summary_large_image", title, description: entry.description, images: [`https://movmash.com/assets/games/${game}-social.jpg`] },
  };
}

/** A game anybody can try alone at once: no account, no room, no server. */
export default async function PlayPage({ params }: Props) {
  const { game } = await params;
  if (!isListedGame(game)) notFound();
  return <PlayAlone gameId={game} />;
}
