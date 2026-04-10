import { Injectable, signal, computed, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { User, LoginRequest } from '../models/user.model';
import { tap, catchError } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'user';
  private readonly API_URL = 'http://localhost:3000/api/auth';

  /** Señal interna para el usuario actual */
  private readonly currentUserSignal = signal<User | null>(null);

  /** Señal pública de solo lectura — usar en templates con currentUser() */
  readonly currentUser = this.currentUserSignal.asReadonly();

  /** Señal computada: true si el usuario está autenticado */
  readonly isAuthenticated = computed(() => !!this.currentUserSignal() || this.hasToken());

  constructor() {
    this.checkStorageToken();
  }

  // ─── Helpers ────────────────────────────────────────────────

  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  private hasToken(): boolean {
    return this.isBrowser && !!localStorage.getItem(this.TOKEN_KEY);
  }

  // ─── Auth Actions ───────────────────────────────────────────

  login(credentials: LoginRequest): Observable<any> {
    return this.http.post<any>(`${this.API_URL}/login`, credentials).pipe(
      tap((res) => {
        const user: User = {
          id: res._id,
          nombre: res.nombre,
          email: res.email,
          rol: res.rol,
        };

        if (this.isBrowser) {
          localStorage.setItem(this.TOKEN_KEY, res.token);
          localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        }

        this.currentUserSignal.set(user);
      }),
      catchError((error) => {
        const errorMsg = error.error?.msg || 'Error al iniciar sesión';
        return throwError(() => ({ message: errorMsg }));
      }),
    );
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.USER_KEY);
    }
    this.currentUserSignal.set(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this.isBrowser ? localStorage.getItem(this.TOKEN_KEY) : null;
  }

  // ─── Private ────────────────────────────────────────────────

  private checkStorageToken(): void {
    if (!this.isBrowser) return;

    const token = localStorage.getItem(this.TOKEN_KEY);
    const userStr = localStorage.getItem(this.USER_KEY);

    if (token && userStr) {
      try {
        this.currentUserSignal.set(JSON.parse(userStr));
      } catch {
        this.logout();
      }
    }
  }
}
