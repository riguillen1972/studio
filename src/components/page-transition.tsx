"use client";

import { motion } from "framer-motion";
import React from "react";
import { APPLE_EASE } from "@/components/apple-motion";

export function PageTransition({ children, className }: { children: React.ReactNode, className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: APPLE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
