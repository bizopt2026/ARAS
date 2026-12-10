import type { Metadata } from "next";
import "./globals.css";
import TestBanner from "@/components/layout/TestBanner";

export const metadata: Metadata = {
  title: "아라스 TEST",
  description: "안전관리 시스템 테스트용 복제 앱 (실제 아라스가 아닙니다)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <TestBanner />
        <div className="pt-7">{children}</div>
      </body>
    </html>
  );
}
