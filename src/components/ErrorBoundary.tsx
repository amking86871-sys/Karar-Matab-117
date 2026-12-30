import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected display error.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Karar Matab render error:', error, info?.componentStack);
  }

  private handleReload = async () => {
    try {
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // ignore cleanup errors and reload anyway
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#f4f8f3] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-emerald-900/15 shadow-lg p-6 text-center space-y-4">
          <h1 className="font-display font-extrabold text-xl text-[#054223]">
            Karar Matab
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Something interrupted loading the storefront. Click below to clear cached files and
            reload cleanly.
          </p>
          {this.state.errorMessage && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2 break-words">
              {this.state.errorMessage}
            </p>
          )}
          <button
            type="button"
            onClick={() => void this.handleReload()}
            className="w-full rounded-xl bg-[#054223] hover:bg-[#074d1b] text-white font-bold py-2.5 px-4 text-sm cursor-pointer transition-colors"
          >
            Reload Website
          </button>
        </div>
      </div>
    );
  }
}
