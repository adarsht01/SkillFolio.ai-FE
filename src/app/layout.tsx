import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SkillFolio — Let your work speak for itself",
  description: "A living, searchable portfolio that helps the right opportunities find you.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
