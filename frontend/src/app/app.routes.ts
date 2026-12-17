import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'MyGarden – Dein Garten beginnt mit einer Idee',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'gardens',
    title: 'Meine Gärten – MyGarden',
    loadComponent: () => import('./features/gardens/garden-list').then((m) => m.GardenList),
  },
  {
    path: 'gardens/:id',
    loadComponent: () => import('./features/canvas/garden-canvas').then((m) => m.GardenCanvas),
  },
  {
    path: 'katalog',
    title: 'Pflanzenkatalog – MyGarden',
    loadComponent: () => import('./katalog/katalog.component').then((m) => m.KatalogComponent),
  },
  {
    path: 'planner',
    title: 'Gartenplaner – MyGarden',
    loadComponent: () => import('./planner/planner.component').then((m) => m.PlannerComponent),
  },
  {
    path: 'planner/:id',
    title: 'Gartenplaner – MyGarden',
    loadComponent: () => import('./planner/planner.component').then((m) => m.PlannerComponent),
  },
  { path: '**', redirectTo: '' },
];