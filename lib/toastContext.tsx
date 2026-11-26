"use client";

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from "react";
import SwipeToast, { SwipeToastCloseReason } from "@/components/SwipeToast";

export type ToastVariant = "default" | "success" | "warning" | "error";

export interface ToastItem {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  variant?: ToastVariant;
  duration?: number;
  closeButton?: boolean;
  dismissible?: boolean;
  open: boolean;
}

export type ToastOptions = Omit<ToastItem, "id" | "open">;

export interface ToastContextValue {
  showToast: (options: ToastOptions) => string;
  dismissToast: (id: string) => void;
  toasts: ToastItem[];
}

const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_VISIBLE_TOASTS = 3;

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, open: false } : t))
    );
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((options: ToastOptions): string => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newToast: ToastItem = {
      ...options,
      id,
      open: true,
      duration: options.duration !== undefined ? options.duration : 4000,
      closeButton: options.closeButton !== undefined ? options.closeButton : true,
      dismissible: options.dismissible !== undefined ? options.dismissible : true,
    };

    setToasts((prev) => {
      const deduplicated = prev.filter((t) => !(t.title === newToast.title && t.variant === newToast.variant));
      const trimmed =
        deduplicated.length >= MAX_VISIBLE_TOASTS
          ? deduplicated.slice(deduplicated.length - (MAX_VISIBLE_TOASTS - 1))
          : deduplicated;
      return [...trimmed, newToast];
    });

    return id;
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast, toasts }}>
      {children}
      {toasts.map((toast, index) => {
        const bottomIndex = toasts.length - 1 - index;
        // Align right edge with the Reconcile Agent launcher (16px) and float cleanly above it
        const bottomOffsetPx = 80 + bottomIndex * 68;

        const isSuccess = toast.variant === "success";
        let background = "var(--ink)";
        let color = "var(--bg)";
        let fuseColor = "var(--brand, #2a4ff0)";
        let iconNode = toast.icon;

        if (isSuccess) {
          background = "var(--brand-fill, #2a4ff0)";
          color = "#ffffff";
          fuseColor = "rgba(255, 255, 255, 0.78)";
          if (!iconNode) {
            iconNode = (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="square"
                strokeLinejoin="miter"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7" />
              </svg>
            );
          }
        } else if (toast.variant === "warning") {
          fuseColor = "#e8b34a";
        } else if (toast.variant === "error") {
          fuseColor = "#c0261f";
        }

        return (
          <SwipeToast
            key={toast.id}
            title={toast.title}
            description={toast.description}
            icon={iconNode}
            actionLabel={toast.actionLabel}
            onAction={toast.onAction}
            open={toast.open}
            duration={toast.duration}
            closeButton={toast.closeButton}
            dismissible={toast.dismissible}
            radius={0}
            background={background}
            color={color}
            fuseColor={fuseColor}
            className={isSuccess ? "cfr-toast-brand" : undefined}
            style={{
              "--st-right": "16px",
              "--st-bottom": `${bottomOffsetPx}px`,
              "--st-z": "90",
              fontFamily: "var(--font-primary)",
            } as React.CSSProperties}
            onClose={(_reason: SwipeToastCloseReason) => {
              if (isMountedRef.current) {
                removeToast(toast.id);
              }
            }}
          />
        );
      })}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    return {
      showToast: () => "",
      dismissToast: () => {},
      toasts: [],
    };
  }
  return context;
}
