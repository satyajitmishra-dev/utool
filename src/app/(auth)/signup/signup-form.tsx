"use client";

import React from "react";
import { OneClickAuth } from "@/components/auth/OneClickAuth";

export function SignupForm() {
  return <OneClickAuth initialMode="up" />;
}
