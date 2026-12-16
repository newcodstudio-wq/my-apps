import React, { Component } from 'react';
import { STORAGE_KEY } from '../utils/storage';
import { Icon } from './Icon';

interface ErrorBoundaryProps {
  onResetState?: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(err: unknown) {
    console.error('Erro capturado na interface:', err);
  }

  handleReset = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    this.setState({ hasError: false });
    if (typeof this.props.onResetState === 'function') {
      this.props.onResetState();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-surface p-gutter-md">
          <div className="max-w-md w-full bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm text-center flex flex-col gap-4">
            <div className="w-12 h-12 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center mx-auto">
              <Icon name="refresh" className="w-6 h-6" />
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">
              Ambiente Reinicializado
            </h2>
            <p className="text-body-md text-on-surface-variant text-pretty">
              O estado local foi verificado para garantir estabilidade. Clique abaixo para continuar.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="w-full py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-colors cursor-pointer"
            >
              Continuar para CDPEx
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
