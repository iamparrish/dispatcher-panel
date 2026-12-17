import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { HospitalDetailPage } from './pages/HospitalDetailPage';
import { AmbulanceDetailPage } from './pages/AmbulanceDetailPage';
import { ContactsPage } from './pages/ContactsPage';
import { FirstAidPage } from './pages/FirstAidPage';
import { MedicinesPage } from './pages/MedicinesPage';
import { AboutPage } from './pages/AboutPage';
import { RequestHelpPage } from './pages/RequestHelpPage';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto my-8 p-6 rounded-2xl bg-[var(--bg-card)] border-2 border-[#D93F45] space-y-4">
          <h1 className="text-xl font-extrabold text-[#D93F45]">Something went wrong displaying this screen</h1>
          <p className="text-sm text-[var(--text-secondary)]">{this.state.message}</p>
          <div className="flex flex-wrap gap-3">
            <a
              href="tel:112"
              className="btn-touch inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#D93F45] text-white font-extrabold"
            >
              Call 112 Immediately
            </a>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="btn-touch px-5 py-3 rounded-xl bg-[#0F7C86] text-white font-bold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export function App() {
  const routerBasename =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/dispatcher-panel')
      ? '/dispatcher-panel'
      : '/';

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <BrowserRouter basename={routerBasename}>
            <Layout>
              <AppErrorBoundary>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/directory" element={<Navigate to="/search" replace />} />
                  <Route path="/hospitals/:id" element={<HospitalDetailPage />} />
                  <Route path="/ambulances/:id" element={<AmbulanceDetailPage />} />
                  <Route path="/contacts" element={<ContactsPage />} />
                  <Route path="/first-aid" element={<FirstAidPage />} />
                  <Route path="/medicines" element={<MedicinesPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/request-help" element={<RequestHelpPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppErrorBoundary>
            </Layout>
          </BrowserRouter>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
