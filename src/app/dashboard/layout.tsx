import { DashboardShellSwitch } from './DashboardShellSwitch';

export default function RootDashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShellSwitch>{children}</DashboardShellSwitch>;
}
