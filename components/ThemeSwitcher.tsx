'use client';

import React from 'react';
import { useTheme, ThemeMode } from '@/lib/themeContext';
import { Sun, Moon, Monitor } from 'lucide-react';

export interface ThemeSwitcherProps {
  className?: string;
  variant?: 'full' | 'compact' | 'drawer';
}

export function ThemeSwitcher({ className = '', variant = 'full' }: ThemeSwitcherProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();

  const options: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    {
      id: 'light',
      label: 'Light',
      icon: <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'dark',
      label: 'Dark',
      icon: <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'system',
      label: 'Auto',
      icon: <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
  ];

  if (variant === 'drawer') {
    return (
      <div className={`flex flex-col space-y-2 ${className}`}>
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-semibold block">
          Appearance
        </span>
        <div
          role="radiogroup"
          aria-label="Theme mode"
          className="inline-flex items-center p-1 rounded-xl bg-black/10 dark:bg-white/[0.06] border border-black/10 dark:border-white/[0.08] w-full"
        >
          {options.map((opt) => {
            const isSelected = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setTheme(opt.id)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-mono transition-all cursor-pointer select-none ${
                  isSelected
                    ? 'bg-white dark:bg-[#252522] text-[#101C3B] dark:text-[#F2F0EA] font-semibold shadow-sm border border-black/5 dark:border-white/[0.08]'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {opt.icon}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Select theme mode"
      className={`inline-flex items-center p-0.5 rounded-full bg-white/80 dark:bg-[#1B1B19]/90 backdrop-blur-md border border-[#E5E3DC] dark:border-white/[0.08] shadow-sm text-xs font-mono select-none ${className}`}
    >
      {options.map((opt) => {
        const isSelected = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={`${opt.label} theme`}
            title={`${opt.label} theme`}
            onClick={() => setTheme(opt.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2146E8] ${
              isSelected
                ? 'bg-[#101C3B] text-white dark:bg-[#3B62FF] dark:text-white font-medium shadow-sm scale-[1.02]'
                : 'text-[#5A6578] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-[#F2F0EA]'
            }`}
          >
            {opt.icon}
            <span className={variant === 'compact' ? 'hidden sm:inline text-[11px]' : 'text-[11px]'}>
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default ThemeSwitcher;
