import { apps, ids, type AppId } from "../apps/registry";
import { sections } from "../apps/Settings";
import type { Page } from "./System";

export type Destination = { id: AppId; title: string; page?: Page };
const keywords: Partial<Record<AppId | Page, string>> = {
  settings: "preferences configuration",
  camera: "photo snapshot webcam",
  spotify: "music audio playlist",
  youtube: "video watch",
  game: "game tictactoe noughts crosses",
  Account: "sign in login user name profile photo avatar email",
  Appearance: "theme light dark mode",
  Display: "brightness screen dim",
  Wallpaper: "background picture desktop image",
  "Desktop & Dock": "magnification icons zoom reset position",
  "Date & Time": "clock seconds 24 hour timezone",
  Accessibility: "reduce motion transparency animations",
  About: "version bloop",
};
const pages = Object.keys(sections) as Page[];
const destinations: Destination[] = [
  ...ids.map((id) => ({ id, title: apps[id].title })),
  ...pages.map((page) => ({ id: "settings" as const, title: page, page })),
];
function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export function searchCatalog(query: string) {
  if (!query.trim()) return destinations;
  const text = normalize(query);
  if (!text) return [];
  const words = text.split(" ");
  return destinations
    .map((item) => {
      const title = normalize(item.title);
      const terms = [
        title,
        keywords[item.page ?? item.id],
        item.page && words.length > 1 ? "settings" : "",
      ].join(" ");
      const score =
        title === text
          ? 4
          : title.startsWith(text)
            ? 3
            : title.includes(text)
              ? 2
              : words.every((word) => terms.includes(word))
                ? 1
                : 0;
      return { item, score };
    })
    .filter((match) => match.score)
    .sort((a, b) => b.score - a.score)
    .map((match) => match.item);
}
