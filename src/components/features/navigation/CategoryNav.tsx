"use client";

/**
 * Why is this in `features/` (and not `ui/`)?
 *
 * This component encodes product-specific navigation for our Polymarket-like app:
 * - fixed category list (Trending/Breaking/New/Politics/…)
 * - writes to global app state (`selectedCategoryAtom`)
 * - owns interaction details for this specific navigation pattern
 *
 * Keeping it in `features/` prevents the reusable UI layer from depending on
 * domain concepts (categories) and state management decisions (Jotai atoms).
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { useAtom } from "jotai";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { selectedCategoryAtom, type CategorySlug } from "@/state/atoms/categories";

const NAV_ITEM_BASE =
  "inline-flex cursor-pointer h-full items-center justify-center whitespace-nowrap rounded-md px-2.5 py-1 text-[14px] font-semibold ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 gap-1.5 transition-colors";

const PRE_DIVIDER_ITEMS: { slug: CategorySlug; label: string }[] = [
  { slug: "breaking", label: "Breaking" },
  { slug: "new", label: "New" },
];

const CATEGORY_ITEMS: { slug: string; label: string }[] = [
  { slug: "politics", label: "Politics" },
  { slug: "sports", label: "Sports" },
  { slug: "crypto", label: "Crypto" },
  { slug: "esports", label: "Esports" },
  { slug: "iran", label: "Iran" },
  { slug: "finance", label: "Finance" },
  { slug: "geopolitics", label: "Geopolitics" },
  { slug: "tech", label: "Tech" },
  { slug: "pop-culture", label: "Culture" },
  { slug: "economy", label: "Economy" },
  { slug: "weather", label: "Weather" },
  { slug: "mentions", label: "Mentions" },
  { slug: "elections", label: "Elections" },
];

const MORE_MENU_ITEMS = [
  {
    href: "/activity",
    label: "Activity",
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
        <path
          d="M2.25 12.75L5.5 9.5L8 12L12.25 6.75L15.75 10.25"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.25 6.75H15.75V10.25"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: "/leaderboard",
    label: "Leaderboard",
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
        <path
          d="M5.25 15.75V10.5C5.25 9.25736 6.25736 8.25 7.5 8.25H10.5C11.7426 8.25 12.75 9.25736 12.75 10.5V15.75"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M2.25 15.75H15.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path
          d="M4.5 8.25L6.75 3.75H11.25L13.5 8.25"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: "/dashboards",
    label: "Dashboards",
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
        <rect x="3" y="10" width="3.5" height="5" rx="0.5" stroke="currentColor" strokeWidth="1.5" />
        <rect x="8.25" y="6" width="3.5" height="9" rx="0.5" stroke="currentColor" strokeWidth="1.5" />
        <rect x="13.5" y="3" width="3.5" height="12" rx="0.5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    href: "/rewards",
    label: "Rewards",
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
        <path
          d="M4.5 7.5H13.5V14.25C13.5 15.0784 12.8284 15.75 12 15.75H6C5.17157 15.75 4.5 15.0784 4.5 14.25V7.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M4.5 7.5V6C4.5 5.17157 5.17157 4.5 6 4.5H12C12.8284 4.5 13.5 5.17157 13.5 6V7.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M9 4.5V15.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M2.25 7.5H4.5M13.5 7.5H15.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
] as const;

const MENU_WIDTH = 220;
const HOVER_CLOSE_MS = 140;

const menuItemClass =
  "flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-[14px] font-medium text-text transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function CategoryNavMore() {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openMenu = useCallback(() => {
    clearCloseTimer();
    setOpen(true);
  }, [clearCloseTimer]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => setOpen(false), HOVER_CLOSE_MS);
  }, [clearCloseTimer]);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
    setPos({ top: r.bottom + 2, left });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect
  useEffect(() => {
    // This state only gates `createPortal` so it never runs during SSR/hydration.
    // It is safe and intentional for this component.
    setMounted(true);
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  useEffect(() => {
    if (!open) return;
    const onScroll = () => updatePosition();
    const onResize = () => updatePosition();
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      clearCloseTimer();
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearCloseTimer();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, clearCloseTimer]);

  const dropdown =
    mounted &&
    open &&
    createPortal(
      <div
        ref={menuRef}
        id={menuId}
        role="menu"
        aria-orientation="vertical"
        className="fixed z-100 min-w-[220px] rounded-xl border border-neutral-100 bg-neutral-25 py-1 shadow-lg shadow-black/20 dark:shadow-black/40"
        style={{ top: pos.top, left: pos.left, width: MENU_WIDTH }}
        onMouseEnter={openMenu}
        onMouseLeave={scheduleClose}
      >
        {MORE_MENU_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            role="menuitem"
            className={`${menuItemClass} text-text-secondary hover:text-text`}
            onClick={() => {
              clearCloseTimer();
              setOpen(false);
            }}
          >
            <span className="shrink-0 text-text-secondary">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </div>,
      document.body
    );

  return (
    <div className="relative my-auto hidden shrink-0 lg:block" onMouseEnter={openMenu} onMouseLeave={scheduleClose}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label="More navigation links"
        data-state={open ? "open" : "closed"}
        data-slot="dropdown-menu-trigger"
        className="group flex h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-[14px] font-medium text-text-secondary outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        More
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 12 12"
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        >
          <polyline
            points="1.75 4.25 6 8.5 10.25 4.25"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
      </button>
      {dropdown}
    </div>
  );
}

function TrendingNavLink({
  label,
  category,
  setCategory,
}: {
  label: string;
  category: CategorySlug;
  setCategory: (slug: CategorySlug) => void;
}) {
  const pathname = usePathname();
  const active =
    category === null && (pathname === "/" || pathname === "/events");

  return (
    <Link
      href="/"
      onClick={() => setCategory(null)}
      className={`${NAV_ITEM_BASE} ${
        active ? "text-text tracking-[-0.005em]" : "text-text-secondary hover:text-text"
      }`}
      aria-current={active ? "page" : undefined}
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18" aria-hidden>
        <path
          d="M1.75,12.25l3.646-3.646c.195-.195,.512-.195,.707,0l3.293,3.293c.195,.195,.512,.195,.707,0l6.146-6.146"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          data-color="color-2"
        />
        <polyline
          points="11.25 5.75 16.25 5.75 16.25 10.75"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </svg>
      <span>{label}</span>
    </Link>
  );
}

function CryptoNavLink({ label }: { label: string }) {
  const pathname = usePathname();
  const active = pathname === "/crypto" || pathname.startsWith("/crypto/");

  return (
    <Link
      href="/crypto"
      className={`${NAV_ITEM_BASE} ${
        active ? "text-text tracking-[-0.005em]" : "text-text-secondary hover:text-text"
      }`}
      aria-current={active ? "page" : undefined}
    >
      <span>{label}</span>
    </Link>
  );
}

function NavItem({
  slug,
  label,
  active,
  onClick,
  children,
}: {
  slug: CategorySlug;
  label: string;
  active: boolean;
  onClick: (slug: CategorySlug) => void;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`${NAV_ITEM_BASE} ${
        active
          ? "text-text tracking-[-0.005em]"
          : "text-text-secondary hover:text-text"
      }`}
      aria-current={active ? "page" : undefined}
      onClick={() => onClick(slug)}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

export function CategoryNav() {
  const [category, setCategory] = useAtom(selectedCategoryAtom);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[1350px] overflow-x-auto px-4 lg:px-6">
      <div className="relative w-full">
        <div className="pointer-events-none absolute bottom-1 left-0 top-1 z-2 w-8 bg-linear-to-r from-background to-transparent opacity-0 transition-opacity duration-200 md:w-16" />
        <div className="no-scrollbar flex h-12 w-full min-w-0 snap-x snap-mandatory items-center overflow-x-auto scroll-px-3 pl-0">
          <TrendingNavLink label="Trending" category={category} setCategory={setCategory} />

          {PRE_DIVIDER_ITEMS.map(({ slug, label }) => (
            <NavItem key={slug} slug={slug} label={label} active={category === slug} onClick={setCategory} />
          ))}

          <div className="mx-2 hidden h-3.5 w-0.5 shrink-0 rounded-full bg-neutral-100 lg:flex" />

          {CATEGORY_ITEMS.map(({ slug, label }) =>
            slug === "crypto" ? (
              <CryptoNavLink key={slug} label={label} />
            ) : (
              <NavItem key={slug} slug={slug} label={label} active={category === slug} onClick={setCategory} />
            )
          )}

          <CategoryNavMore />
        </div>
        <div className="pointer-events-none absolute bottom-1 right-0 top-1 z-2 w-8 bg-linear-to-l from-background to-transparent opacity-0 transition-opacity duration-200 md:w-16" />
      </div>
    </div>
  );
}

