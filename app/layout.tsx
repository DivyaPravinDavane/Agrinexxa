import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { CartProvider } from "@/components/providers/CartProvider";
import { Web3Provider } from "@/components/providers/Web3Provider";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Agri Nexxa — Shop • Share • Earn | Multi-Level Agri Commerce",
  description:
    "Turn your agricultural product purchases into recurring multi-level earnings with Agri Nexxa's 10-level Web3-verified agent referral platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={jakarta.className}>
        <Web3Provider>
          <AuthProvider>
            <CartProvider>{children}</CartProvider>
          </AuthProvider>
        </Web3Provider>
      </body>
    </html>
  );
}
