import React, { useMemo } from 'react';
import App from '../../../App';
import { DashboardV11 } from '../dashboard/DashboardV11';
import { HeaderV11 } from './HeaderV11';
import { SidebarV11 } from './SidebarV11';
import { BottomNavV11 } from './BottomNavV11';
import { ThemeProviderV11, useThemeV11 } from './ThemeProviderV11';
function FooterV11({ children }: React.PropsWithChildren) {
  const { theme } = useThemeV11();
  return <div data-eq-v11 data-theme={theme} className="v11-footer">{children}</div>;
}
function ApplicationBridge() {
  const { theme } = useThemeV11();
  const chrome = useMemo(() => ({ Dashboard: DashboardV11, Header: HeaderV11, Sidebar: SidebarV11, BottomNav: BottomNavV11, Footer: FooterV11, theme }), [theme]);
  // Stable App position and component types: theme changes never key/remount the application.
  return <App chrome={chrome}/>;
}
export function ApplicationChromeV11() { return <ThemeProviderV11><ApplicationBridge/></ThemeProviderV11>; }
