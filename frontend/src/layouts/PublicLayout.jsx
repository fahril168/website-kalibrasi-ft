import React from "react";
import { Outlet } from "react-router-dom";

export function PublicLayout() {
  return (
    <div className="min-h-screen w-full bg-background text-on-background font-body antialiased">
      <Outlet />
    </div>
  );
}
