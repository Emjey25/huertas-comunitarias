import { Inject } from "@angular/core";
import { AuthService } from "../services/auth.service";
import { Router } from "@angular/router";


export const authGuard = () => {
    const authService = Inject(AuthService);
    const router = Inject(Router);

    if (authService.is_authenticated()) {
        return true;
    }

    return router.createUrlTree(['/auth/login']);


}
