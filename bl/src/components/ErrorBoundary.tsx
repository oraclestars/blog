import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BSDblog ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="fixed inset-0 z-0 flex items-center justify-center bg-[var(--bg)] p-6 text-center text-[var(--fg)]">
            <div className="max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface-solid)] p-6 shadow-xl">
              <h2 className="font-display text-xl font-bold">Mode 2D Aman Aktif</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Tampilan WebGL mengalami kendala pada perangkat ini. Seluruh tools, artikel, dan dokumentasi BSDblog tetap dapat diakses sepenuhnya.
              </p>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
