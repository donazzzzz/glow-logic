import { Routes } from "@angular/router";
import { authGuard, guestGuard } from "./core/guards/auth.guard";
import { unsavedChangesGuard } from "./core/guards/unsaved-changes.guard";

export const routes: Routes = [
  {
    path: "",
    pathMatch: "full",
    loadComponent: () =>
      import("./features/home/home.component").then(
        (module) => module.HomeComponent,
      ),
  },
  {
    path: "catalog",
    loadComponent: () =>
      import("./features/catalog/catalog.component").then(
        (module) => module.CatalogComponent,
      ),
  },
  {
    path: "shelf",
    loadComponent: () =>
      import("./features/shelf/shelf-list/shelf-list.component").then(
        (module) => module.ShelfListComponent,
      ),
  },
  {
    path: "shelf/:id/edit",
    loadComponent: () =>
      import("./features/shelf/shelf-edit/shelf-edit.component").then(
        (module) => module.ShelfEditComponent,
      ),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: "shelf/:id",
    loadComponent: () =>
      import("./features/shelf/shelf-detail/shelf-detail.component").then(
        (module) => module.ShelfDetailComponent,
      ),
  },
  {
    path: "routines",
    loadComponent: () =>
      import("./features/routines/routines.component").then(
        (module) => module.RoutinesComponent,
      ),
  },
  {
    path: "trending",
    loadComponent: () =>
      import("./features/trending/trending.component").then(
        (module) => module.TrendingComponent,
      ),
  },
  {
    path: "profile",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/profile/profile.component").then(
        (module) => module.ProfileComponent,
      ),
  },
  {
    path: "login",
    canActivate: [guestGuard],
    loadComponent: () =>
      import("./features/auth/login.component").then(
        (module) => module.LoginComponent,
      ),
  },
  {
    path: "**",
    loadComponent: () =>
      import("./features/not-found/not-found.component").then(
        (module) => module.NotFoundComponent,
      ),
  },
];
