import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmDialogComponent } from './confirm-dialog.component';

describe('ConfirmDialogComponent', () => {
  let fixture: ComponentFixture<ConfirmDialogComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('title', 'Eliminar categoría');
    fixture.componentRef.setInput('message', '¿Seguro que deseas eliminar "Zapatillas"?');
    fixture.componentRef.setInput('confirmText', 'Eliminar');
    fixture.detectChanges();
  });

  const boton = (texto: string) =>
    [...fixture.nativeElement.querySelectorAll('button')].find((b: HTMLButtonElement) =>
      b.textContent?.trim() === texto,
    ) as HTMLButtonElement;

  it('muestra título y mensaje', () => {
    expect(fixture.nativeElement.textContent).toContain('Eliminar categoría');
    expect(fixture.nativeElement.textContent).toContain('¿Seguro que deseas eliminar "Zapatillas"?');
  });

  it('emite confirmed al confirmar', () => {
    let confirmado = false;
    fixture.componentInstance.confirmed.subscribe(() => (confirmado = true));
    boton('Eliminar').click();
    expect(confirmado).toBe(true);
  });

  it('emite cancelled al cancelar', () => {
    let cancelado = false;
    fixture.componentInstance.cancelled.subscribe(() => (cancelado = true));
    boton('Cancelar').click();
    expect(cancelado).toBe(true);
  });

  it('cerrado no renderiza nada', () => {
    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('');
  });
});
