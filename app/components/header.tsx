"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bars3Icon, MoonIcon, SunIcon, XMarkIcon } from "@heroicons/react/24/outline";

const navItems = [
  { name: "about", href: "/about" },
  { name: "projects", href: "/projects" },
  { name: "notes", href: "/notes" },
];

export default function Header({
  menuOpen,
  setMenuOpen,
}: {
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
}) {
  const pathname = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.dataset.theme === "dark");
  }, []);

  const closeMenu = useCallback(() => setMenuOpen(false), [setMenuOpen]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.dataset.theme = "dark";
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {}
  };

  const isActive = (href: string) =>
    mounted && (pathname === href || pathname.startsWith(href + "/"));

  // Escape closes the menu and returns focus to the button; Tab stays inside the sheet
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu();
        menuButtonRef.current?.focus();
        return;
      }

      if (e.key === "Tab" && sheetRef.current) {
        const focusable = [
          menuButtonRef.current,
          ...Array.from(
            sheetRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")
          ),
        ].filter((el): el is HTMLElement => el !== null);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen, closeMenu]);

  // Move focus into the sheet when it opens. Focus the sheet itself, not its first link:
  // iPhone Safari draws a focus box around a link focused this way, even after a tap.
  useEffect(() => {
    if (menuOpen) {
      sheetRef.current?.focus();
    }
  }, [menuOpen]);

  const themeIcon = dark ? (
    <SunIcon aria-hidden="true" />
  ) : (
    <MoonIcon aria-hidden="true" />
  );
  const themeLabel = dark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <>
      <header className="header-div">
        <Link href="/" className="wordmark" onClick={closeMenu}>
          baird langenbrunner
        </Link>

        {/* Desktop and tablet: text links and the theme toggle */}
        <nav className="header-desktop" aria-label="Main navigation">
          <ul className="header-content">
            {navItems.map((item) => (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={isActive(item.href) ? "active-link" : ""}
                  aria-current={isActive(item.href) ? "page" : undefined}
                >
                  {item.name}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="theme-toggle"
                onClick={toggleTheme}
                aria-label={themeLabel}
              >
                {themeIcon}
              </button>
            </li>
          </ul>
        </nav>

        {/* Phone: one menu button */}
        <button
          ref={menuButtonRef}
          type="button"
          className="menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
        >
          {menuOpen ? <XMarkIcon aria-hidden="true" /> : <Bars3Icon aria-hidden="true" />}
        </button>
      </header>

      {menuOpen && (
        <nav
          id="mobile-menu"
          className="menu-sheet"
          ref={sheetRef}
          tabIndex={-1}
          aria-label="Mobile navigation"
        >
          <ul>
            {navItems.map((item) => (
              <li key={item.name}>
                <Link
                  href={item.href}
                  onClick={closeMenu}
                  className={isActive(item.href) ? "active-link" : ""}
                  aria-current={isActive(item.href) ? "page" : undefined}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="menu-theme"
            onClick={toggleTheme}
            aria-label={themeLabel}
          >
            {themeIcon}
            <span>{dark ? "light mode" : "dark mode"}</span>
          </button>
        </nav>
      )}
    </>
  );
}
