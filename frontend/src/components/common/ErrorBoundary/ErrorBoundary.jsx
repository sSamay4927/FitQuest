import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Uncaught error:", error, errorInfo);
        this.setState({ errorInfo });
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-4 bg-red-900/20 border border-red-500 rounded-lg text-red-200">
                    <h3 className="text-lg font-bold mb-2">Something went wrong in the visualization</h3>
                    <p className="mb-2">{this.state.error && this.state.error.toString()}</p>
                    <button
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded text-white text-sm font-medium transition-colors"
                        onClick={() => this.setState({ hasError: false })}
                    >
                        Try Again
                    </button>
                    {this.props.fallback}
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
