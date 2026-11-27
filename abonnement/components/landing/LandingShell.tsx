import type { LandingViewer } from "@/lib/landing-session";
import LandingNav from "@/components/landing/LandingNav";
import LandingFooter from "@/components/landing/LandingFooter";

type LandingShellProps = {
  viewer?: LandingViewer | null;
  children: React.ReactNode;
};

export default function LandingShell({ viewer, children }: LandingShellProps) {
  return (
    <div className="min-h-screen bg-white">
      <LandingNav viewer={viewer} />
      <main>{children}</main>
      <LandingFooter />
    </div>
  );
}
