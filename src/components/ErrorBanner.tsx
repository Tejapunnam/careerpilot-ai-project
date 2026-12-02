import { AlertTriangle, FlaskConical, RefreshCw } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  isRateLimit?: boolean;
  onRetry?: () => void;
  onOpenDemoMode?: () => void;
  onDismiss?: () => void;
}

export function ErrorBanner({
  message,
  isRateLimit = false,
  onRetry,
  onOpenDemoMode,
  onDismiss,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-950/30 px-5 py-4 text-sm text-rose-200"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-medium text-rose-100">
            {isRateLimit ? 'Gemini AI quota limit reached' : 'Unable to complete AI request'}
          </p>
          <p className="text-rose-200/85 leading-relaxed">{message}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {onOpenDemoMode && (
          <button
            type="button"
            onClick={onOpenDemoMode}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 px-3.5 py-2 text-xs font-medium text-amber-100 hover:bg-amber-500/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Explore Demo Mode
          </button>
        )}
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 px-3.5 py-2 text-xs font-medium text-rose-100 hover:bg-rose-500/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try Again
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg px-3 py-2 text-xs font-medium text-rose-300 hover:text-rose-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
