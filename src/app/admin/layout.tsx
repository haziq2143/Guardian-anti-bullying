import { AdminWorkspaceShell } from "@/components/AdminWorkspaceShell";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AdminWorkspaceShell>{children}</AdminWorkspaceShell>;
}
