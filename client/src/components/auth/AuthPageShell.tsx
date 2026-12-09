import { ReactNode } from 'react';

interface AuthPageShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthPageShell({ eyebrow, title, description, children }: AuthPageShellProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="grid overflow-hidden rounded-[2rem] border border-border bg-surface shadow-card lg:min-h-[620px] lg:grid-cols-[1fr_0.9fr]">
        <div className="relative min-h-[260px] overflow-hidden bg-brown-900 lg:min-h-full">
          <img
            src="https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&q=85"
            alt="Fresh sourdough loaves at Golden Crust"
            width={1200}
            height={900}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brown-900/90 via-brown-900/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-7 text-cream-50 sm:p-10">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">A little more Golden Crust</p>
            <p className="max-w-md font-display text-3xl leading-tight sm:text-4xl">
              Your next good morning starts here.
            </p>
          </div>
        </div>

        <div className="flex items-center px-6 py-10 sm:px-10 lg:px-12">
          <div className="mx-auto w-full max-w-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">{eyebrow}</p>
            <h1 className="font-display text-3xl leading-tight text-text-primary sm:text-4xl">{title}</h1>
            <p className="mb-8 mt-3 text-sm leading-relaxed text-text-secondary">{description}</p>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
