import { BrowserRouter, Route, Routes } from "react-router";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { DashboardPage } from "@/routes/DashboardPage";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { PageSectionsPage } from "@/routes/PageSectionsPage";
import { PagesPage } from "@/routes/PagesPage";
import { ProjectFormPage } from "@/routes/ProjectFormPage";
import { ProjectsPage } from "@/routes/ProjectsPage";
import { SectionEditPage } from "@/routes/SectionEditPage";
import { SettingsPage } from "@/routes/SettingsPage";

// The admin lives under /admin on the production domain, so the router uses that base path.
export function App() {
  return (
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
  );
}
