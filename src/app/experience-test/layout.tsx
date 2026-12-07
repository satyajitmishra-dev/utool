import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Experience Testbed | utool",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ExperienceTestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
