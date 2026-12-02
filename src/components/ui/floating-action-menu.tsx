"use client";

import React, { MouseEvent, useEffect, useId, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

type FloatingActionMenuProps = {
  options: {
    label: string;
    onClick: () => void;
    Icon?: React.ReactNode;
  }[];
  className?: string;
  /** Accessible name for the toggle button. */
  label?: string;
};

// Adapted from the floating action menu: it sits in the page header (not fixed to a corner)
// and its list drops down below the button, since there is no room above it at the top right.
const FloatingActionMenu = ({ options, className, label = "Menu" }: FloatingActionMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const openedByKeyboard = useRef(false);
  const menuId = useId();
  const reduceMotion = useReducedMotion();

  const toggleMenu = (event: MouseEvent<HTMLButtonElement>) => {
    // A click with detail 0 came from Enter or Space, so focus moves into the list.
    openedByKeyboard.current = event.detail === 0;
    setIsOpen((open) => !open);
  };

  // While open: close on a tap outside, Escape closes, arrow keys move between options.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function focusItem(index: number) {
      const count = itemRefs.current.length;
      itemRefs.current[(index + count) % count]?.focus();
    }

    function handlePointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      const current = itemRefs.current.findIndex((item) => item === document.activeElement);

      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        toggleRef.current?.focus();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        focusItem(current + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        focusItem(current < 0 ? -1 : current - 1);
      } else if (event.key === "Tab") {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <Button
        ref={toggleRef}
        aria-controls={isOpen ? menuId : undefined}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={label}
        onClick={toggleMenu}
        className="h-11 w-11 rounded-full bg-ink/85 p-0 text-ground shadow-[0_0_20px_rgba(0,0,0,0.2)] hover:bg-ink"
      >
        <motion.div
          animate={{ rotate: isOpen ? 90 : 0 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 300, damping: 20 }
          }
        >
          {/* The bars turn a quarter and become a close mark while the list is open. */}
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </motion.div>
      </Button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label={label}
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, x: 10, y: -10, filter: "blur(10px)" }
            }
            animate={{ opacity: 1, x: 0, y: 0, filter: "blur(0px)" }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, x: 10, y: -10, filter: "blur(10px)" }
            }
            transition={
              reduceMotion
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 300, damping: 20, delay: 0.05 }
            }
            onAnimationStart={() => {
              if (openedByKeyboard.current) {
                openedByKeyboard.current = false;
                requestAnimationFrame(() => itemRefs.current[0]?.focus());
              }
            }}
            className="absolute right-0 top-full z-50 mt-2"
          >
            <div className="flex w-max flex-col items-stretch gap-2">
              {options.map((option, index) => (
                <motion.div
                  key={option.label}
                  initial={reduceMotion ? false : { opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
                  transition={{ duration: reduceMotion ? 0 : 0.3, delay: reduceMotion ? 0 : index * 0.05 }}
                >
                  <Button
                    ref={(element) => {
                      itemRefs.current[index] = element;
                    }}
                    role="menuitem"
                    onClick={() => {
                      setIsOpen(false);
                      option.onClick();
                    }}
                    className="flex h-11 w-full items-center justify-start gap-2 rounded-xl border-none bg-ink px-4 font-sans text-sm font-semibold text-ground shadow-[0_0_20px_rgba(0,0,0,0.2)] hover:bg-ink/85"
                  >
                    {option.Icon}
                    <span>{option.label}</span>
                  </Button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FloatingActionMenu;
