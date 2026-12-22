import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { LoginPage } from "@/components/auth/LoginPage";
import { DashboardPage } from "@/routes/DashboardPage";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { PageSectionsPage } from "@/routes/PageSectionsPage";
import { PagesPage } from "@/routes/PagesPage";
import { ProjectFormPage } from "@/routes/ProjectFormPage";
import { ProjectsPage } from "@/routes/ProjectsPage";
import { SectionEditPage } from "@/routes/SectionEditPage";
import { SettingsPage } from "@/routes/SettingsPage";
import { getSession } from "@/services/admin-api";

// "expired": the sign-in ended while working. The page stays open under the sign-in screen, so nothing typed is lost.
type SignIn = "checking" | "in" | "out" | "expired";

// The admin lives under /admin on the production domain, so the router uses that base path.
export function App() {
  const [signIn, setSignIn] = useState<SignIn>("checking");

  useEffect(() => {
    getSession()
      .then((session) => setSignIn(session.signedIn ? "in" : "out"))
      .catch(() => setSignIn("out"));
    // Any request that gets a 401 (the sign-in ended) sends the admin back to the sign-in screen.
    const signedOut = () => setSignIn((current) => (current === "in" || current === "expired" ? "expired" : "out"));
    window.addEventListener("admin-signed-out", signedOut);
    return () => window.removeEventListener("admin-signed-out", signedOut);
  }, []);

  if (signIn === "checking") return <div className="min-h-svh bg-[#f7f1ec]" />;
  if (signIn === "out") return <LoginPage onSignedIn={() => setSignIn("in")} />;

  return (
    <>
    {signIn === "expired" && (
      <div className="fixed inset-0 z-50 overflow-auto">
        <LoginPage onSignedIn={() => setSignIn("in")} />
      </div>
    )}
    <BrowserRouter basename="/admin">
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="pages" element={<PagesPage />} />
          <Route path="pages/:page" element={<PageSectionsPage />} />
          <Route path="pages/:page/:key" element={<SectionEditPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/new" element={<ProjectFormPage />} />
          <Route path="projects/:id" element={<ProjectFormPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
    </>
  );
}
