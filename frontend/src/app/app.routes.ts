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
    title: 'Gartenplaner – MyGarden',
    loadComponent: () => import('./features/planner/garden-planner').then((m) => m.GardenPlanner),
  },
  { path: '**', redirectTo: '' },
];
