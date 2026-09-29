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
      // Keep only up to (MAX_VISIBLE_TOASTS - 1) previous toasts to prevent uncontrolled stacking
      const trimmed = prev.length >= MAX_VISIBLE_TOASTS ? prev.slice(prev.length - (MAX_VISIBLE_TOASTS - 1)) : prev;
      return [...trimmed, newToast];
    });

    return id;
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast, toasts }}>
      {children}
      {/* Toast rendering layer */}
      {toasts.map((toast, index) => {
        // Calculate stacking offset: index from bottom
        const bottomIndex = toasts.length - 1 - index;
        const offsetPx = 28 + bottomIndex * 68;

        let fuseColor = "#10b981"; // Emerald default / success
        if (toast.variant === "warning") fuseColor = "#f59e0b";
        else if (toast.variant === "error") fuseColor = "#f43f5e";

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
            fuseColor={fuseColor}
            style={{
              "--st-offset": `${offsetPx}px`,
              "--st-z": "60",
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
