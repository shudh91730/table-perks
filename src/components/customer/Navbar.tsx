import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Flame, Gamepad2, ShoppingBag, UtensilsCrossed, Receipt, LogIn, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";

export function Navbar() {
  const { table, cart, setCartOpen, activeOrderId } = useStore();
  const { user, signOut } = useAuth();
  const count = cart.reduce((s, l) => s + l.quantity, 0);
  const linkCls =
    "relative flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground";
  const active = { className: "text-foreground bg-secondary" };

  return (
    <header className="glass sticky top-0 z-40 border-b border-border">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link to="/menu" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground glow-primary">
            <Flame className="h-5 w-5" />
          </span>
          <span className="hidden font-display text-lg font-bold sm:block">Ember &amp; Oak</span>
        </Link>
        {table !== null && (
          <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold text-primary">
            Table {String(table).padStart(2, "0")}
          </span>
        )}

        <nav className="ml-auto flex items-center gap-1">
          <Link to="/menu" className={linkCls} activeProps={active}>
            <UtensilsCrossed className="h-4 w-4" />
            <span className="hidden md:inline">Menu</span>
          </Link>
          {activeOrderId ? (
            <Link to="/order-status/$id" params={{ id: activeOrderId }} className={linkCls} activeProps={active}>
              <Receipt className="h-4 w-4" />
              <span className="hidden md:inline">My Order</span>
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
            </Link>
          ) : (
            <span className={`${linkCls} cursor-not-allowed opacity-40`} title="Place an order first">
              <Receipt className="h-4 w-4" />
              <span className="hidden md:inline">My Order</span>
            </span>
          )}
          {activeOrderId ? (
            <Link to="/games" search={{ order: activeOrderId }} className={linkCls} activeProps={active}>
              <Gamepad2 className="h-4 w-4" />
              <span className="hidden md:inline">Lounge &amp; Games</span>
              <motion.span
                animate={{ opacity: [1, 0.45, 1] }}
                transition={{ duration: 1.4, repeat: Infinity }}
                className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-accent-foreground glow-accent"
              >
                Play &amp; Win
              </motion.span>
            </Link>
          ) : (
            <span className={`${linkCls} cursor-not-allowed opacity-40`} title="Unlocks after you order">
              <Gamepad2 className="h-4 w-4" />
              <span className="hidden md:inline">Lounge &amp; Games</span>
            </span>
          )}
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => setCartOpen(true)}
            className="relative ml-1 grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground glow-primary"
            aria-label="Open cart"
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <motion.span
                key={count}
                initial={{ scale: 0.4 }}
                animate={{ scale: 1 }}
                className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[11px] font-bold text-background"
              >
                {count}
              </motion.span>
            )}
          </motion.button>
          {user ? (
            <button onClick={() => signOut().then(() => toast.success("Signed out"))} className={linkCls} title={user.email ?? ""}>
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">Sign out</span>
            </button>
          ) : (
            <Link to="/auth" className={linkCls}>
              <LogIn className="h-4 w-4" />
              <span className="hidden md:inline">Sign in</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
