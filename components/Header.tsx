import React from "react";
import { LiquidGlassNavbar } from "./LiquidGlassNavbar";

interface HeaderProps {
  hasResults: boolean;
  onReset: () => void;
  onNavigate?: (sectionId: string) => void;
  showMobileMenuToggle?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  hasResults,
  onReset,
  onNavigate,
  showMobileMenuToggle = false,
}) => {
  return (
    <LiquidGlassNavbar
      hasResults={hasResults}
      onReset={onReset}
      onNavigate={onNavigate}
      showMobileMenuToggle={showMobileMenuToggle}
    />
  );
};

export default Header;
