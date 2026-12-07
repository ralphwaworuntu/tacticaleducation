import { Outlet } from "react-router-dom";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { BackgroundAtmosphere } from "@/components/common/BackgroundAtmosphere";

export function AdminLayout() {
  return (
    <div className="te-atmosphere-shell relative flex h-[100dvh] overflow-hidden bg-[#F4F7FB]">
      <BackgroundAtmosphere />
      <AdminSidebar />
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <AdminTopbar />
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto w-full min-w-0 max-w-[1500px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
