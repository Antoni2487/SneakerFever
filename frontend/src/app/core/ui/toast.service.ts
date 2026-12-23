import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  tipo: 'success' | 'error';
  mensaje: string;
}

/** Notificaciones globales. Cualquier componente las publica; app-toast-host las muestra. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();
  private siguienteId = 1;

  success(mensaje: string): void {
    this.agregar('success', mensaje);
  }

  error(mensaje: string): void {
    this.agregar('error', mensaje);
  }

  dismiss(id: number): void {
    this._toasts.update((lista) => lista.filter((t) => t.id !== id));
  }

  private agregar(tipo: Toast['tipo'], mensaje: string): void {
    const id = this.siguienteId++;
    this._toasts.update((lista) => [...lista, { id, tipo, mensaje }]);
    setTimeout(() => this.dismiss(id), 4000);
  }
}
