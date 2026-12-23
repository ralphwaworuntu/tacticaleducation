import { useCallback, useEffect, useState } from "react";
import { Outlet, useBlocker } from "react-router-dom";
import { toast } from "sonner";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { BackgroundAtmosphere } from "@/components/common/BackgroundAtmosphere";

export function AdminLayout() {
  const [saveLabel, setSaveLabel] = useState("");
  const blocker = useBlocker(Boolean(saveLabel));
  const canLeave = useCallback(() => {
    if (!saveLabel) return true;
    toast.warning(`Klik “${saveLabel}” sebelum meninggalkan absensi.`, {
      id: "attendance-navigation",
    });
    return false;
  }, [saveLabel]);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    canLeave();
    blocker.reset();
  }, [blocker, canLeave]);
  return (
    <div className="te-atmosphere-shell relative flex h-[100dvh] overflow-hidden bg-[#F4F7FB]">
      <BackgroundAtmosphere />
      <AdminSidebar />
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <AdminTopbar canLeave={canLeave} />
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 sm:px-5 sm:py-5 xl:px-8">
          <div className="mx-auto w-full min-w-0 max-w-[1500px]">
            <Outlet context={setSaveLabel} />
          </div>
        </main>
      </div>
    </div>
  );
}
