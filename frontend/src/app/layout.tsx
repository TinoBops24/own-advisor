import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { QuestionnaireProvider } from "@/context/QuestionnaireContext";

// Manrope typeface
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
    <html lang="en">
      <body className={manrope.variable}>
        <QuestionnaireProvider>{children}</QuestionnaireProvider>
      </body>
    </html>
  );
}
