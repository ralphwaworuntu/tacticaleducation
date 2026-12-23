import type { ReactNode } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import "./attendance.css";

type ShellProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
  children: ReactNode;
};

export function Shell({ title, action, compact, description, children }: ShellProps) {
  return (
    <section className={description ? "attendance attendance-dashboard" : "attendance"}>
      {compact ? (
        <div className="att-context">{action}</div>
      ) : (
        <PageHeader
          variant="panel"
          eyebrow={location.pathname.startsWith("/mentor") ? "Mentor" : "Admin"}
          description={description}
          title={title}
          action={action}
        />
      )}
      {children}
    </section>
  );
}
