import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred in the observatory.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ASTRAEON boundary caught error:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-screen">
          <div className="glass-card error-boundary-card">
            <p className="eyebrow-gold">ASTRAEON OBSERVATORY</p>
            <h2>A cosmic anomaly interrupted rendering</h2>
            <p>{this.state.errorMessage}</p>
            <button
              type="button"
              className="primary-cosmic-btn"
              onClick={() => window.location.reload()}
            >
              Realign Observatory →
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
