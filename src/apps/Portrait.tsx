import { useState } from "react";
import { useSystem } from "../desktop/System";
export default function Portrait({
  size = "normal",
  photo,
  avatar,
}: {
  size?: "normal" | "large" | "small" | "account";
  photo?: string;
  avatar?: string;
}) {
  const { profile, prefs, googlePhoto } = useSystem();
  const choice = avatar ?? profile.avatar;
  const src = (photo ?? prefs.photo) || (choice === "google" ? googlePhoto : "");
  const [failed, setFailed] = useState<string>();
  return (
    <div
      className={`portrait ${{ normal: "", small: "size-6! text-sm!", account: "mx-auto size-19! text-[44px]!", large: "size-[clamp(72px,12dvh,116px)]! border-2 border-white/45 text-[clamp(38px,6dvh,64px)]! shadow-xl" }[size]}`}
    >
      {src && src !== failed ? (
        <img
          className="size-full min-h-0 object-cover"
          alt="Profile photo"
          referrerPolicy="no-referrer"
          onError={() => setFailed(src)}
          src={src}
        />
      ) : (
        (choice === "google" ? "🌊" : choice)
      )}
    </div>
  );
}
export async function thumbnail(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Choose a JPG, PNG or WebP up to 10 MB.");
  const image = await createImageBitmap(file);
  try {
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 320;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#e7eaf2";
    ctx.fillRect(0, 0, 320, 320);
    ctx.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      320,
      320,
    );
    const result = canvas.toDataURL("image/jpeg", 0.85);
    if (result.length >= 160000)
      throw new Error("Photo is too detailed. Try a smaller image.");
    return result;
  } finally {
    image.close();
  }
}
