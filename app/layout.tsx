import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AMLA — Autonomous ML Agent",
    template: "%s · AMLA",
  },
  description:
    "Upload a dataset. Let AI analyse, prepare, and select the right machine learning algorithm. Get a trained model, with every decision explained.",
};

const themeScript = `
try {
  var stored = localStorage.getItem('amla-theme');
  var dark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
} catch (e) {}
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
