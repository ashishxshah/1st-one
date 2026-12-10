import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Database access error (${parsed.operationType || 'operation'}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen bg-[#0B0B10] text-[#F4F4F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#111119] border border-[#292936] rounded-xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#F87171]/15 border border-[#F87171]/30 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6 text-[#F87171]" />
            </div>
            <h1 className="text-lg font-semibold">Something went wrong</h1>
            <p className="text-sm text-[#92929F] break-words">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-sm font-semibold hover:bg-[#9575f8] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Brainlyst
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
