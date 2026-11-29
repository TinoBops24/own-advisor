import type { Metadata } from "next";
import { Manrope } from "next/font/google";
// layers.css first: it fixes the cascade-layer order before any other CSS arrives
import "./layers.css";
import "./globals.css";
import { Theme } from "@astryxdesign/core/theme";
import { QuestionnaireProvider } from "@/context/QuestionnaireContext";
import { defaultThemeSlug, themeModes, themes } from "../astryx-themes";

// Manrope typeface. On <html> so the forest theme's font tokens can read --font-manrope
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "Buy or Rent Advisor",
  description:
    "A transparent, explainable buy-versus-rent recommendation based on your real numbers.",
  icons: { icon: "/logo.svg" },
};

// Answers live in memory for the flow; refresh loses progress by design
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={manrope.variable}>
      <body>
        <Theme theme={themes[defaultThemeSlug]} mode={themeModes[defaultThemeSlug] ?? "light"}>
          <QuestionnaireProvider>{children}</QuestionnaireProvider>
        </Theme>
      </body>
    </html>
  );
}
