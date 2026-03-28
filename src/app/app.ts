import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoginTs } from './modules/auth/pages/login/login.ts';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, LoginTs],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('huertas-comunitarias');
}
