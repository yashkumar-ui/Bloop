// Bloop uses browser-side Supabase and has no server routes.
const staticBuild = process.env.BLOOP_STATIC_EXPORT === "true";

export default {
  devIndicators: false,
  ...(staticBuild && {
    output: "export",
    images: { unoptimized: true },
  }),
};
