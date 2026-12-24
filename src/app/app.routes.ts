import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'painel' },
  {
    path: 'painel',
    title: 'Painel | Controle de Equipamentos',
    loadComponent: () => import('./paginas/painel/painel').then((m) => m.Painel),
  },
  {
    path: 'equipamentos',
    title: 'Equipamentos | Controle de Equipamentos',
    loadComponent: () => import('./paginas/equipamentos/equipamentos').then((m) => m.Equipamentos),
  },
  {
    path: 'emprestimos',
    title: 'Empréstimos | Controle de Equipamentos',
    loadComponent: () => import('./paginas/emprestimos/emprestimos').then((m) => m.Emprestimos),
  },
  { path: '**', redirectTo: 'painel' },
];
