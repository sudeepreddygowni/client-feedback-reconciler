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
      const trimmed = prev.length >= MAX_VISIBLE_TOASTS ? prev.slice(prev.length - (MAX_VISIBLE_TOASTS - 1)) : prev;
      return [...trimmed, newToast];
    });

    return id;
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast, toasts }}>
      {children}
      {toasts.map((toast, index) => {
        const bottomIndex = toasts.length - 1 - index;
        const offsetPx = 28 + bottomIndex * 68;

        let fuseColor = "#0b7a4a";
        if (toast.variant === "warning") fuseColor = "#e8b34a";
        else if (toast.variant === "error") fuseColor = "#c0261f";

        return (
          <SwipeToast
            key={toast.id}
            title={toast.title}
            description={toast.description}
            icon={toast.icon}
            actionLabel={toast.actionLabel}
            onAction={toast.onAction}
            open={toast.open}
            duration={toast.duration}
            closeButton={toast.closeButton}
            dismissible={toast.dismissible}
            radius={0}
            background="var(--ink)"
            color="var(--bg)"
            fuseColor={fuseColor}
            style={{
              "--st-offset": `${offsetPx}px`,
              "--st-z": "90",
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
