import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login';
import { RecommendationsComponent } from './pages/recommendations/recommendations';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'recommendations', component: RecommendationsComponent },
   { path: '**', redirectTo: 'login' },
];
