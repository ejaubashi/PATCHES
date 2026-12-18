"use client";

import Link from "next/link";
import { useEffect } from "react";

export function OpenStamp() {
  useEffect(() => {
    window.location.replace("../city/#p87");
  }, []);

  return <Link href="/city/#p87" className="chip">Open the stamp</Link>;
}
