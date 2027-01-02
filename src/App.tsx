import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";
import DocumentPage from "./pages/DocumentPage";
import AuthorProfile from "./pages/AuthorProfile";
import Admin from "./pages/Admin";
import Bibliography from "./pages/Bibliography";
import Collections from "./pages/Collections";
import About from "./pages/About";
import DomainPage from "./pages/DomainPage";
import Rules from "./pages/Rules";
import { SiteFooter } from "@/components/SiteFooter";
import { Coulisse } from "@/components/bonhommes/Coulisse";
import { ScrollToTop } from "@/components/ScrollToTop";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

/** Chaque nouvelle page apparaît en fondu. */
const FonduDePage = ({ children }: { children: React.ReactNode }) => (
  <div key={useLocation().pathname} className="entree-page">{children}</div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <FonduDePage>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/document/:id" element={<DocumentPage />} />
          <Route path="/auteur/:id" element={<AuthorProfile />} />
          <Route path="/bibliographie" element={<Bibliography />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/a-propos" element={<About />} />
          <Route path="/regles" element={<Rules />} />
          <Route path="/domaine/:slug" element={<DomainPage />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </FonduDePage>
        <SiteFooter />
        <Coulisse />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
