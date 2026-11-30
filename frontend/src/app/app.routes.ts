import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home').then(m => m.HomePage),
    title: 'Descubrí Jujuy sin auto — JujuyGo',
  },
  {
    path: 'explorar',
    loadComponent: () => import('./explorar/explorar').then(m => m.ExplorarPage),
    title: 'Explorar lugares — JujuyGo',
  },
  {
    path: 'imperdibles',
    loadComponent: () => import('./imperdibles/imperdibles').then(m => m.ImperdiblesPage),
    title: 'Imperdibles de Jujuy — JujuyGo',
  },
  {
    path: 'dormir',
    loadComponent: () => import('./dormir/dormir').then(m => m.DormirPage),
    title: 'Dónde dormir en Jujuy — JujuyGo',
  },
  {
    path: 'sobre',
    loadComponent: () => import('./institucional/sobre').then(m => m.SobrePage),
    title: 'Sobre JujuyGo — JujuyGo',
  },
  {
    path: 'preguntas-frecuentes',
    loadComponent: () => import('./institucional/preguntas').then(m => m.PreguntasPage),
    title: 'Preguntas frecuentes — JujuyGo',
  },
  {
    path: 'zonas',
    loadComponent: () => import('./zonas/zonas').then(m => m.ZonasPage),
    title: 'Zonas de Jujuy — JujuyGo',
  },
  {
    path: 'mapas',
    loadComponent: () => import('./mapas/mapas').then(m => m.MapasPage),
    title: 'Mapa de Jujuy — JujuyGo',
  },
  {
    path: 'mapas-preview',
    loadComponent: () => import('./mapas-preview/mapas-preview').then(m => m.MapasPreviewPage),
    title: 'Líneas de colectivo (preview) — JujuyGo',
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
