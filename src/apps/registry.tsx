import Camera from "./Camera";
import Game from "./Game";
import Settings from "./Settings";
export type AppProps = {
  active: boolean;
  wallpaper: string;
  change: (name: string) => void;
};
type App = {
  title: string;
  icon: string;
  Content: React.ComponentType<AppProps>;
};
export const apps = {
  settings: { title: "System Settings", icon: "settings", Content: Settings },
  camera: { title: "Camera", icon: "camera", Content: Camera },
  spotify: {
    title: "Spotify",
    icon: "spotify",
    Content: () => (
      <iframe
        title="Spotify"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        src="https://open.spotify.com/embed/playlist/37i9dQZF1DXdpQPPZq3F7n?theme=0"
      />
    ),
  },
  youtube: {
    title: "YouTube",
    icon: "youtube",
    Content: () => (
      <iframe
        title="YouTube"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        src="https://www.youtube.com/embed/U2SVCCENLjE"
      />
    ),
  },
  game: { title: "Tic Tac Toe", icon: "tic", Content: Game },
} satisfies Record<string, App>;
export type AppId = keyof typeof apps;
export const ids = Object.keys(apps) as AppId[];
