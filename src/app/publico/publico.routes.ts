import { Routes } from '@angular/router';

/**
 * Formulários abertos ao público (sem login). Uma rota por formulário, em minúsculas e sem hífen.
 * Para adicionar um novo formulário, veja o README.md desta pasta.
 */
export const PUBLICO_ROUTES: Routes = [
  {
    path: 'dinamicadeculto',
    title: 'Dinâmica de culto',
    loadComponent: () =>
      import('./dinamica-de-culto/dinamica-de-culto.component').then(m => m.DinamicaDeCultoComponent),
  },
  // Futuros (dependem de endpoints na API):
  // { path: 'dnaimagine', loadComponent: () => import('./dna-imagine/dna-imagine.component').then(m => m.DnaImagineComponent) },
  // { path: 'listadepresenca', loadComponent: () => import('./lista-de-presenca/lista-de-presenca.component').then(m => m.ListaDePresencaComponent) },
];
