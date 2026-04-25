import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Synapse AI – Intelligent Learning Graph",
  description:
    "A visual, DAG-based learning intelligence system that transforms unstructured learning into a structured, dependency-driven graph.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="h-full flex flex-col bg-gray-950">{children}</body>
    </html>
  );
}
