import { Routes } from '@angular/router';
import { AddTrip } from './add-trip/add-trip';
import { EditTrip } from './edit-trip/edit-trip';
import { TripListing } from './trip-listing/trip-listing';
import { Login } from './login/login';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'add-trip', component: AddTrip, canActivate: [authGuard] },
  // The trip code travels in the URL, so refreshing or bookmarking the edit page works
  { path: 'edit-trip/:code', component: EditTrip, canActivate: [authGuard] },
  { path: 'login', component: Login },
  { path: '', component: TripListing, pathMatch: 'full' },
  { path: '**', redirectTo: '' }
];
