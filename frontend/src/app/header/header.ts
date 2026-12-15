import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// The bar at the top of every page. It's a partial, a piece of HTML
// that app.html shows above whichever page is open.
@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.html',
})
export class Header {}
