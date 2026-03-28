import { Injectable, signal, computed, PLATFORM_ID, inject } from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { Router } from "@angular/router";
import { User, LoginRequest, LoginResponse } from "../models/user.model";
import { Observable, of } from "rxjs";
import { delay, tap } from "rxjs/operators";



@Injectable({
    providedIn: 'root'
})

export class AuthService {

    // BehaviorSubject para el estado de autenticación

    private currentUserSubject = signal<User | null>(null);
    private currentUser = this.currentUserSubject.asReadonly();
    private isAuthenticated = computed(() => !!this.currentUserSubject());

    private readonly TOKEN_KEY = 'auth_token';
    private platformId = inject(PLATFORM_ID);

    constructor(private router: Router) {
        //this.checkStorageToken();
    }

    // Helper para verificar si estamos en el navegador
    private get isBrowser(): boolean {
        return isPlatformBrowser(this.platformId);
    }

    // crear procedimiento de simulacion del login y guardar el token en el local storage

    login(credentials: LoginRequest): Observable<LoginResponse> {
        const mockResponse: LoginResponse = {
            token: 'jwt-token-simulado-' + Date.now(),
            user: {
                id: 1,
                nombre: 'Mónica',
                email: credentials.email,
                rol: 'admin',
            },
        };

        return of(mockResponse).pipe(
            delay(1000),
            tap(res => {
                if (this.isBrowser) {
                    localStorage.setItem(this.TOKEN_KEY, res.token);
                }
                this.currentUserSubject.set(res.user);
            })
        );

    }

    // Logout 

    logout(): void {
        if (this.isBrowser) {
            localStorage.removeItem(this.TOKEN_KEY);
        }
        this.currentUserSubject.set(null);
        this.router.navigate(['/auth/login']);
    }

    // si el usuario esta autenticado

    is_authenticated(): boolean {
        if (!this.isBrowser) {
            return false;
        }
        return !!localStorage.getItem(this.TOKEN_KEY);
    }

    // procesdimiento para chequear token falso 

    checkStorageToken(): void {
        if (this.isBrowser && localStorage.getItem(this.TOKEN_KEY)) {
            this.currentUserSubject.set({
                id: 1,
                nombre: 'Mónica',
                email: 'monica@example.com',
                rol: 'admin',
            })
        }
    }








}

