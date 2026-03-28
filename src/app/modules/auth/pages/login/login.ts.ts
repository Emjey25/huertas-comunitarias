import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { Router } from '@angular/router';

import { ReactiveFormsModule } from '@angular/forms';


@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.ts.html',
  styleUrl: './login.ts.scss',
})
export class LoginTs implements OnInit {

  // incializamos las variables con las señales loginform , isLoading , errorMensagge

  loginForm!: FormGroup;
  isLoading = signal(false);
  errorMensagge = signal('');


  constructor(private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {
    // incializamos el formulario y verificamos si el usuario esta autentificado 
    if (this.authService.is_authenticated()) {
      this.router.navigate(['/dashboard']);
    }

    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  // retornamos el login form controls 

  get f() {
    return this.loginForm.controls;
  }

  // funcion para manejar el envio del formulario

  onSubmit() {
    if (this.loginForm.invalid) {
      return;
    }

    this.isLoading.set(true);
    this.errorMensagge.set('');

    const credentials = this.loginForm.value;

    this.authService.login(credentials).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.isLoading.set(false);
        this.errorMensagge.set(error.message);
      }
    });
  }



}
