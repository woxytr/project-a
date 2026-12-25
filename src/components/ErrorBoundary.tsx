import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: ''
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Beklenmeyen bir uygulama hatası oluştu.'
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('WatchWith ErrorBoundary caught error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#121317] text-[#e3e2e8] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-[#1a1b20] border border-[#343439] p-6 shadow-2xl flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#93000a]/30 border border-[#ffb4ab]/30 flex items-center justify-center text-[#ffb4ab]">
              <span className="material-symbols-outlined text-[28px]">error_outline</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h1 className="font-headline-sm text-lg font-bold text-white">
                Bir Şeyler Ters Gitti
              </h1>
              <p className="text-xs text-[#bacac7] leading-relaxed">
                Uygulama beklenmedik bir hata ile karşılaştı. Oturumunuz güvende, sayfayı yenileyerek devam edebilirsiniz.
              </p>
            </div>
            {this.state.errorMessage && (
              <div className="w-full p-3 rounded-xl bg-[#0d0e12] border border-[#343439]/60 text-[11px] font-timecode text-[#ffb4ab] break-words max-h-28 overflow-y-auto text-left">
                {this.state.errorMessage}
              </div>
            )}
            <div className="flex items-center gap-2.5 w-full pt-1">
              <button
                type="button"
                onClick={this.handleReset}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#292a2e] hover:bg-[#343439] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Tekrar Dene
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#00201e] text-xs font-bold shadow-[0_0_16px_rgba(98,249,238,0.3)] hover:brightness-105 transition-all cursor-pointer"
              >
                Sayfayı Yenile
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
