import { Routes } from '@angular/router';
import { Menu } from './menu/menu';
import { Staff } from './staff/staff';

export const routes: Routes = [
  { path: '', component: Menu },
  { path: 'staff', component: Staff },
];
