import "./globals.css";
import type { ReactNode } from "react";
export const metadata = {
  title: "Bloop — Desktop",
  description: "Music, games and more on your personal web desktop.",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
