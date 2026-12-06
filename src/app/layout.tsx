import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Do Digitals — Digital Agency & Learning Academy",
    template: "%s | Do Digitals",
  },
  description:
    "Do Digitals is a premium digital agency and learning academy. Web development, design, marketing, and expert-led courses that turn skills into careers.",
  keywords: [
    "do digitals",
    "digital agency",
    "web development",
    "graphic design",
    "digital marketing",
    "online courses",
    "freelancing",
  ],
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "Do Digitals — Digital Agency & Learning Academy",
    description: "Premium digital services and practical, mentor-led courses.",
    siteName: "Do Digitals",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Do Digitals",
    description: "Premium digital services and practical, mentor-led courses.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} font-sans antialiased bg-background text-foreground`}
      >
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}
  disableTransitionOnChange>
          {children}
          <Toaster richColors position="top-right" closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
