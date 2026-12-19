"use client";

import React from "react";
import { OneClickAuth } from "@/components/auth/OneClickAuth";

export function LoginForm() {
  return <OneClickAuth initialMode="choose" />;
}
