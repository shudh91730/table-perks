import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Navbar } from "./Navbar";
import { CartDrawer } from "./CartDrawer";

export function CustomerShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <Navbar />
      <motion.main initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mx-auto max-w-6xl px-4 pb-24 pt-6">
        {children}
      </motion.main>
      <CartDrawer />
    </div>
  );
}
