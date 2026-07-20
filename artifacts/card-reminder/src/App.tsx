import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, Redirect } from 'wouter';

import Dashboard from '@/pages/dashboard';
import CardsPage from '@/pages/cards';
import CardDetailPage from '@/pages/card-detail';
import BillsPage from '@/pages/bills';
import LoginPage from '@/pages/login';
import { AuthProvider, useAuth } from '@/lib/auth';
import { Spinner } from '@/components/ui/spinner';

const queryClient = new QueryClient();

/** Gate authenticated routes: show a loader while resolving, redirect to /login if signed out. */
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center">
        <Spinner className="h-6 w-6 text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/">
        <RequireAuth><Dashboard /></RequireAuth>
      </Route>
      <Route path="/cards">
        <RequireAuth><CardsPage /></RequireAuth>
      </Route>
      <Route path="/cards/:id">
        <RequireAuth><CardDetailPage /></RequireAuth>
      </Route>
      <Route path="/bills">
        <RequireAuth><BillsPage /></RequireAuth>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
