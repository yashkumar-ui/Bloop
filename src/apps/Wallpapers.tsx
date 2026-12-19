import Image from "next/image";
export const backgrounds = [
  "macos.jpg",
  ...[1, 2, 3, 4, 5, 7, 8].map((n) => "wallpaper" + n + ".jpg"),
  "hannah.png",
  "wallpaper.jpg",
];
export default function Wallpapers({
  wallpaper,
  change,
}: {
  wallpaper: string;
  change: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(140px,100%),1fr))] gap-3.5 p-4">
      {backgrounds.map((name, i) => (
        <button
          className="rounded-xl aria-pressed:outline-3 aria-pressed:outline-offset-3 aria-pressed:outline-blue-400"
          key={name}
          aria-pressed={name === wallpaper}
          onClick={() => change(name)}
        >
          <Image
            className="aspect-[1.6] h-auto w-full rounded-xl object-cover"
            width={256}
            height={160}
            src={"/assets/" + name}
            alt={"Wallpaper " + (i + 1)}
          />
        </button>
      ))}
    </div>
  );
}
