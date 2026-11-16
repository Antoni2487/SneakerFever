import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { authInterceptor } from './core/auth/auth.interceptor';
import { errorInterceptor } from './core/http/error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // Orden: auth envuelve a errores, así el 401 ya llega convertido en ApiError.
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    // Antes de la primera navegación, recupera la sesión desde la cookie de refresh.
    provideAppInitializer(() => inject(AuthService).bootstrap()),
  ],
};
