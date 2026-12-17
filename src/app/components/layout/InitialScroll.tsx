"use client";

import { useEffect } from "react";

import { settleInitialScroll } from "@/lib/scroll-on-load";

export default function InitialScroll() {
  useEffect(() => {
    settleInitialScroll();
  }, []);

  return null;
}
