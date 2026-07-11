import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { QuestionnaireProvider } from "@/context/QuestionnaireContext";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  title: "Buy or Rent Advisor",
  description:
    "A transparent, explainable buy-versus-rent recommendation based on your real numbers.",
};

// Answers live in memory for the whole flow. Refresh loses progress by design.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${jetbrainsMono.variable}`}>
        <QuestionnaireProvider>{children}</QuestionnaireProvider>
      </body>
    </html>
  );
}
