import { CaseHandlerShell } from "@/components/CaseHandlerShell";

export default function CasesLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <CaseHandlerShell>{children}</CaseHandlerShell>;
}
