import React from 'react';
import ErrorState from './ui/ErrorState';

/**
 * ErrorBoundary - يلتقط أي خطأ في render ويظهر شاشة خطأ احترافية بدل انهيار الشاشة كاملة
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught an error:', error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-[400px] p-6">
          <ErrorState
            error={this.state.error?.message || 'حدث خطأ غير متوقع'}
            title="حدث خطأ في الصفحة"
            onRetry={this.handleRetry}
            className="w-full max-w-md"
          />
        </div>
      );
    }

    return this.props.children;
  }
}
