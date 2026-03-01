"use client";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "react-hot-toast";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <title>AlgoTrading Bot - Indian Markets</title>
        <meta name="description" content="AI-powered algorithmic trading bot for NSE/BSE/MCX" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <AuthProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "#1e2433",
                color: "#e2e8f0",
                border: "1px solid #334155",
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
