import { useEffect, useRef, useState } from "react";
export default function Camera({ active }: { active: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!active || photo) return;
    let disposed = false,
      stream: MediaStream | undefined;
    setReady(false);
    setError(false);
    async function start() {
      try {
        const feed = await navigator.mediaDevices.getUserMedia({ video: true });
        if (disposed || !video.current) {
          feed.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = feed;
        video.current.srcObject = feed;
      } catch {
        if (!disposed) setError(true);
      }
    }
    start();
    return () => {
      disposed = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active, photo, attempt]);
  function capture() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")?.drawImage(v, 0, 0);
    setPhoto(canvas.toDataURL("image/jpeg", 0.92));
  }
  return (
    <div
      className={`
        flex h-full min-h-[220px] flex-col items-center justify-center gap-4 bg-[#101016]
        text-white short:min-h-[155px] short:gap-1 [&_video]:h-[70%] [&_video]:w-full
        [&_video]:object-contain [&_img]:h-[70%] [&_img]:w-full [&_img]:object-contain
      `}
    >
      {photo ? (
        <>
          <img src={photo} alt="Snapshot" />
          <div>
            <button className="pill" onClick={() => setPhoto("")}>
              Retake
            </button>{" "}
            <a className="pill" href={photo} download="Bloop.jpg">
              Save photo
            </a>
          </div>
        </>
      ) : error ? (
        <>
          <p>Camera unavailable. Check camera access.</p>
          <button className="pill" onClick={() => retry(attempt + 1)}>
            Try again
          </button>
        </>
      ) : (
        <>
          <video
            autoPlay
            muted
            playsInline
            ref={video}
            onPlaying={() => setReady(true)}
          />
          <button disabled={!ready} className="pill" onClick={capture}>
            Take photo
          </button>
        </>
      )}
    </div>
  );
}
