import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import { Suspense, lazy } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import ScrollToTop from "./components/ScrollToTop";
import Home from "./pages/Home";

// Code-split pages for better performance (lazy loading)
const Home2 = lazy(() => import("./pages/Home2"));
const Article = lazy(() => import("./pages/Article"));
const Rubrique = lazy(() => import("./pages/Rubrique"));
const Subscription = lazy(() => import("./pages/Subscription"));
const Kiosque = lazy(() => import("./pages/Kiosque"));
const UserAccount = lazy(() => import("./pages/UserAccount"));
const Auth = lazy(() => import("./pages/Auth"));
const SearchPage = lazy(() => import("./pages/Search"));
const Contact = lazy(() => import("./pages/Contact"));
const Favorites = lazy(() => import("./pages/Favorites"));
const About = lazy(() => import("./pages/About"));
const Personalities = lazy(() => import("./pages/Personalities"));
const PersonalityDetail = lazy(() => import("./pages/PersonalityDetail"));
const Government = lazy(() => import("./pages/Government"));
const Archives = lazy(() => import("./pages/Archives"));
const ArchiveDetail = lazy(() => import("./pages/ArchiveDetail"));
const KiosqueArchives = lazy(() => import("./pages/KiosqueArchives"));
const Statistics = lazy(() => import("./pages/Statistics"));
const Tenders = lazy(() => import("./pages/Tenders"));
const Jobs = lazy(() => import("./pages/Jobs"));
const JobDetail = lazy(() => import("./pages/JobDetail"));
const FactChecking = lazy(() => import("./pages/FactChecking"));
const Multimedia = lazy(() => import("./pages/Multimedia"));
const Advertising = lazy(() => import("./pages/Advertising"));
const MajorEvents = lazy(() => import("./pages/MajorEvents"));
const AnnoncesLegales = lazy(() => import("./pages/AnnoncesLegales")); // Planned extra
const InstitutionalInfo = lazy(() => import("./pages/InstitutionalInfo"));
const RecruiterSpace = lazy(() => import("./pages/RecruiterSpace"));

/**
 * DESIGN PHILOSOPHY: Premium Institutional Media Platform — Cameroon Tribune
 * 
 * PALETTE: Vert Institutionnel (#0A8A43), Vert Profond (#066833), Rouge Tribune (#F21F26),
 *          Bleu Monde (#1FA9E1), Jaune (#E8C21A)
 * TYPO: Merriweather (lecture) + Inter (interface)
 * 
 * ROUTES:
 * / - Homepage (12 zones éditoriales hiérarchisées)
 * /accueil-2 - Homepage variante 2 (layout linéaire)
 * /politique, /economie, /societe, /regions, /international, /sports, /culture, /presidentiel - Rubriques
 * /article - Page article (lecture premium + paywall)
 * /subscription - Tunnel d'abonnement (3 formules SOPECAM)
 * /kiosque - Kiosque numérique (PDF/e-Paper)
 * /account - Espace utilisateur (profil, abonnements, factures)
 * /publicite - Publicité
 * /connexion, /inscription - Authentification
 * /recherche - Recherche avancée
 */

// Loading fallback component
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-[#E8C21A] border-t-[#0A8A43] rounded-full animate-spin mx-auto mb-4" />
        <p className="text-[#667085] font-medium">Chargement...</p>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/accueil-2"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Home2 />
          </Suspense>
        )}
      </Route>
        <Route path="/multimedia">
          <Suspense fallback={null}>
            <Multimedia />
          </Suspense>
        </Route>
      {/* Rubriques individuelles */}
      <Route path="/article/:slug?">
        <Suspense fallback={<PageLoader />}>
          <Article />
        </Suspense>
      </Route>
      <Route path={"/politique"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Rubrique />
          </Suspense>
        )}
      </Route>
      <Route path={"/economie"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Rubrique />
          </Suspense>
        )}
      </Route>
      <Route path={"/societe"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Rubrique />
          </Suspense>
        )}
      </Route>
      <Route path={"/regions"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Rubrique />
          </Suspense>
        )}
      </Route>
      <Route path={"/international"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Rubrique />
          </Suspense>
        )}
      </Route>
      <Route path={"/sports"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Rubrique />
          </Suspense>
        )}
      </Route>
      <Route path={"/culture"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Rubrique />
          </Suspense>
        )}
      </Route>
      <Route path={"/presidentiel"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Rubrique />
          </Suspense>
        )}
      </Route>
      {/* Ancien /rubrique redirige vers /politique */}
      <Route path={"/rubrique"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Rubrique />
          </Suspense>
        )}
      </Route>
      <Route path={"/subscription"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Subscription />
          </Suspense>
        )}
      </Route>
      <Route path={"/kiosque"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Kiosque />
          </Suspense>
        )}
      </Route>
      <Route path={"/account"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <UserAccount />
          </Suspense>
        )}
      </Route>
      <Route path={"/recherche"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <SearchPage />
          </Suspense>
        )}
      </Route>
      <Route path={"/contact"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Contact />
          </Suspense>
        )}
      </Route>
      <Route path={"/favorites"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Favorites />
          </Suspense>
        )}
      </Route>
      <Route path={"/about"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <About />
          </Suspense>
        )}
      </Route>
      <Route path={"/personnalites"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Personalities />
          </Suspense>
        )}
      </Route>
      <Route path={"/gouvernement"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Government />
          </Suspense>
        )}
      </Route>
      <Route path={"/archives/:id"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <ArchiveDetail />
          </Suspense>
        )}
      </Route>
      <Route path={"/archives"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Archives />
          </Suspense>
        )}
      </Route>
      <Route path={"/kiosque/archives"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <KiosqueArchives />
          </Suspense>
        )}
      </Route>
      <Route path={"/statistics"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Statistics />
          </Suspense>
        )}
      </Route>
      <Route path={"/personnalites/:id"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <PersonalityDetail />
          </Suspense>
        )}
      </Route>
      <Route path={"/personnalite/:id"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <PersonalityDetail />
          </Suspense>
        )}
      </Route>
      <Route path={"/appels-offres"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Tenders />
          </Suspense>
        )}
      </Route>
      <Route path={"/emplois/:id"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <JobDetail />
          </Suspense>
        )}
      </Route>
      <Route path={"/emplois"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Jobs />
          </Suspense>
        )}
      </Route>
      <Route path={"/fact-check"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <FactChecking />
          </Suspense>
        )}
      </Route>
      <Route path={"/publicite"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Advertising />
          </Suspense>
        )}
      </Route>
      <Route path={"/grands-evenements"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <MajorEvents />
          </Suspense>
        )}
      </Route>
      <Route path={"/annonces-legales"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <AnnoncesLegales />
          </Suspense>
        )}
      </Route>
      {[
        "/newsletter",
        "/mobile",
        "/legal",
        "/privacy",
        "/cookies",
        "/sitemap",
        "/partenariats",
        "/publications",
        "/cgu",
        "/conditions-abonnement",
      ].map((path) => (
        <Route key={path} path={path}>
          {() => (
            <Suspense fallback={<PageLoader />}>
              <InstitutionalInfo />
            </Suspense>
          )}
        </Route>
      ))}
      <Route path={"/recruteur"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <RecruiterSpace />
          </Suspense>
        )}
      </Route>
      <Route path={"/abonnement"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Subscription />
          </Suspense>
        )}
      </Route>
      <Route path={"/connexion"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Auth />
          </Suspense>
        )}
      </Route>
      <Route path={"/inscription"}>
        {() => (
          <Suspense fallback={<PageLoader />}>
            <Auth />
          </Suspense>
        )}
      </Route>
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
      >
        <TooltipProvider>
          <Toaster />
          <ScrollToTop />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
