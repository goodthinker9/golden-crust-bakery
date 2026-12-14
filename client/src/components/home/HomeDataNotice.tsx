interface HomeDataNoticeProps {
  message: string;
  onRetry?: () => void;
}

export function HomeDataNotice({ message, onRetry }: HomeDataNoticeProps) {
  return (
    <div
      role={onRetry ? 'alert' : 'status'}
      className="rounded-2xl border border-border bg-surface px-5 py-6 text-center"
    >
      <p className="text-sm leading-relaxed text-text-secondary">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 text-sm font-semibold text-text-primary underline decoration-accent decoration-2 underline-offset-4 transition-colors hover:text-accent-ink"
        >
          Try again
        </button>
      )}
    </div>
  );
}
