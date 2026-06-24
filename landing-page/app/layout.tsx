import type { Metadata } from "next";
import { Poppins, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";

const poppins = Poppins({ subsets: ["latin"], display: "swap", weight: "400" });
const playfair_display = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  weight: "400",
});

export const metadata: Metadata = {
  title: "Oreonis NG | Modernizing Job Search Experience",
  description: "Find smarter matches. Let AI do the job hunt for you.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair_display.className} ${poppins.className}`}
    >
      <body className="min-h-full flex flex-col">
        <Header />
        <main>{children}</main>
      </body>
    </html>
  );
}
