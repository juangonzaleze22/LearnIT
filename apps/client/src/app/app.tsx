import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { AppShell } from '@/components/app-shell';
import { Spinner } from '@/components/ui/spinner';
import { AuthProvider } from '@/features/auth/auth-provider';
import { LoginPage } from '@/features/auth/login-page';
import { RegisterPage } from '@/features/auth/register-page';
import { GuestRoute, LandingRoute, ProtectedRoute } from '@/features/auth/route-guards';
import { ThemeProvider } from '@/features/theme/theme-provider';
import { AppHomePage } from '@/pages/app-home-page';
import { HomePage } from '@/pages/home-page';
import { LearningPathPage } from '@/pages/learning-path-page';
import { LessonPage } from '@/pages/lesson-page';
import { LibraryPage } from '@/pages/library-page';
import { LibraryTopicPage } from '@/pages/library-topic-page';
import { NotFoundPage } from '@/pages/not-found-page';
import { PlacementPage } from '@/pages/placement-page';
import { ProfilePage } from '@/pages/profile-page';
import { ReviewPage } from '@/pages/review-page';
import { SceneCallPage } from '@/pages/scene-call-page';
import { SceneDetailPage } from '@/pages/scene-detail-page';
import { ScenesPage } from '@/pages/scenes-page';

const ArenaPage = lazy(() =>
  import('@/pages/arena-page').then((module) => ({ default: module.ArenaPage })),
);
const ArenaRankingPage = lazy(() =>
  import('@/pages/arena-ranking-page').then((module) => ({
    default: module.ArenaRankingPage,
  })),
);
const ArenaRoomPage = lazy(() =>
  import('@/pages/arena-room-page').then((module) => ({ default: module.ArenaRoomPage })),
);

function LazyPage({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Spinner />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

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
    <ThemeProvider>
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
                  <Route path="/app/library" element={<LibraryPage />} />
                  <Route path="/app/library/:slug" element={<LibraryTopicPage />} />
                  <Route path="/app/scenes" element={<ScenesPage />} />
                  <Route path="/app/scenes/:sceneId" element={<SceneDetailPage />} />
                  <Route path="/app/scenes/:sceneId/call" element={<SceneCallPage />} />
                <Route path="/app/arena" element={<LazyPage><ArenaPage /></LazyPage>} />
                <Route
                  path="/app/arena/ranking"
                  element={<LazyPage><ArenaRankingPage /></LazyPage>}
                />
                <Route
                  path="/app/arena/room/:code"
                  element={<LazyPage><ArenaRoomPage /></LazyPage>}
                />
                <Route
                  path="/app/arena/speaking"
                  element={<Navigate to="/app/arena" replace />}
                />
                <Route
                  path="/app/arena/speaking/ranking"
                  element={<Navigate to="/app/arena/ranking?mode=speaking" replace />}
                />
                  <Route path="/app/review" element={<ReviewPage />} />
                  <Route path="/app/profile" element={<ProfilePage />} />
                  <Route path="/app/*" element={<NotFoundPage variant="app" />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
