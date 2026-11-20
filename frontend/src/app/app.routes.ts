import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home').then(m => m.HomePage),
    title: 'Descubrí Jujuy sin auto — JujuyGo',
  },
  {
    path: 'lugares/:slug',
    loadComponent: () => import('./lugar-detalle/lugar-detalle').then(m => m.LugarDetallePage),
    title: 'Lugar — JujuyGo',
  },
  {
    path: 'como-llegar',
    loadComponent: () => import('./como-llegar/como-llegar').then(m => m.ComoLlegarPage),
    title: 'Cómo llegar — JujuyGo',
  },
  {
    path: 'como-llegar/:slugLugar',
    loadComponent: () => import('./como-llegar/como-llegar').then(m => m.ComoLlegarPage),
    title: 'Cómo llegar — JujuyGo',
  },
  {
    path: 'travesia',
    loadComponent: () => import('./travesia/travesia').then(m => m.TravesiaPage),
    title: 'Armá tu travesía — JujuyGo',
  },
  {
    path: '**',
    loadComponent: () => import('./no-encontrado/no-encontrado').then(m => m.NoEncontradoPage),
    title: 'Página no encontrada — JujuyGo',
  },
];
