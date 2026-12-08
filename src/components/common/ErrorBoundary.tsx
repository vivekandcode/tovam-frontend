import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md rounded-2xl border border-rose-400/20 bg-rose-400/5 p-6">
            <h2 className="text-lg font-semibold text-rose-200">Something went wrong</h2>
            <p className="mt-2 text-sm text-slate-300">
              {this.state.message || 'An unexpected rendering error occurred.'}
            </p>
            <div className="mt-4">
              <Button
                variant="secondary"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                Reload view
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

