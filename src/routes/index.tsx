import { createFileRoute } from "@tanstack/react-router";
import { GameScreen } from "@/components/game/GameScreen";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Aura RNG — Roll for rare auras" },
      { name: "description", content: "Roll for auras, catch falling luck and speed potions, craft gears and grow your aura storage." },
      { property: "og:title", content: "Aura RNG — Roll for rare auras" },
      { property: "og:description", content: "Roll for auras, catch falling potions, craft gears and grow your storage." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GameScreen,
});
