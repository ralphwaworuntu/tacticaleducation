import { Outlet } from "react-router-dom";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { BackgroundAtmosphere } from "@/components/common/BackgroundAtmosphere";

export function PublicLayout() {
  return (
    <div className="te-atmosphere-shell min-h-screen overflow-x-clip bg-slate-50">
      <BackgroundAtmosphere />
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
