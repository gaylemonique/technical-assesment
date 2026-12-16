"use client";

import { usePathname } from "next/navigation";

import { NavLinks } from "./nav-links";

export function ActiveNav() {
  return <NavLinks pathname={usePathname()} />;
}
