'use client';

import { Component, ErrorInfo, ReactNode } from 'react';
import { motion } from 'framer-motion';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('[ErrorBoundary] Caught error:', error, errorInfo);
        // TODO: Send to error tracking service (e.g., Sentry)
    }

    handleReset = () => {
        this.setState({ hasError: false, error: null });
    };

    render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div className="flex min-h-[400px] items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="max-w-md rounded-2xl border border-red-500/20 bg-gradient-to-br from-red-500/10 to-orange-500/10 p-8 text-center backdrop-blur-xl"
                    >
                        <div className="mb-4 text-6xl">⚠️</div>
                        <h2 className="mb-2 text-2xl font-bold text-white">Something went wrong</h2>
                        <p className="mb-6 text-sm text-white/70">
                            We encountered an unexpected error. Please try refreshing the page or contact support if the issue persists.
                        </p>
                        <button
                            onClick={this.handleReset}
                            className="rounded-xl bg-white/10 px-6 py-3 font-bold text-white transition-colors hover:bg-white/20"
                        >
                            Try Again
                        </button>
                    </motion.div>
                </div>
            );
        }

        return this.props.children;
    }
}
