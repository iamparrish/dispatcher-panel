import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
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
import { TrackRequestPage } from './pages/TrackRequestPage';
import { LoginPage } from './pages/LoginPage';
import { DispatcherPanelPage } from './pages/DispatcherPanelPage';
import { ProviderDashboardPage } from './pages/ProviderDashboardPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <BrowserRouter>
              <Layout>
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
                  <Route path="/track" element={<TrackRequestPage />} />
                  <Route path="/track/:code" element={<TrackRequestPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/dispatcher" element={<DispatcherPanelPage />} />
                  <Route path="/provider" element={<ProviderDashboardPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            </BrowserRouter>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
