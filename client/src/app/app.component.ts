import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppModalWrapperComponent } from './shared/modals/app-modal-wrapper/app-modal-wrapper.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AppModalWrapperComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  title = 'Alert Center for Analytics';
}
