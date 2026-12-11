import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { AppShell } from '@/components/app-shell';
import { AuthProvider } from '@/features/auth/auth-provider';
import { LoginPage } from '@/features/auth/login-page';
import { RegisterPage } from '@/features/auth/register-page';
import { GuestRoute, LandingRoute, ProtectedRoute } from '@/features/auth/route-guards';
import { AppHomePage } from '@/pages/app-home-page';
import { HomePage } from '@/pages/home-page';
import { LearningPathPage } from '@/pages/learning-path-page';
import { LessonPage } from '@/pages/lesson-page';
import { PlacementPage } from '@/pages/placement-page';
import { ProfilePage } from '@/pages/profile-page';
import { ReviewPage } from '@/pages/review-page';
import { SceneCallPage } from '@/pages/scene-call-page';
import { SceneDetailPage } from '@/pages/scene-detail-page';
import { ScenesPage } from '@/pages/scenes-page';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route element={<LandingRoute />}>
              <Route path="/" element={<HomePage />} />
            </Route>

            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/app" element={<AppHomePage />} />
                <Route path="/app/placement" element={<PlacementPage />} />
                <Route path="/app/learn" element={<LearningPathPage />} />
                <Route path="/app/lessons/:lessonId" element={<LessonPage />} />
                <Route path="/app/scenes" element={<ScenesPage />} />
                <Route path="/app/scenes/:sceneId" element={<SceneDetailPage />} />
                <Route path="/app/scenes/:sceneId/call" element={<SceneCallPage />} />
                <Route path="/app/review" element={<ReviewPage />} />
                <Route path="/app/profile" element={<ProfilePage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
