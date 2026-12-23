import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaginatorComponent } from './paginator.component';

describe('PaginatorComponent', () => {
  let fixture: ComponentFixture<PaginatorComponent>;

  function render(page: number, totalPages: number, totalElements = 25) {
    fixture = TestBed.createComponent(PaginatorComponent);
    fixture.componentRef.setInput('page', page);
    fixture.componentRef.setInput('totalPages', totalPages);
    fixture.componentRef.setInput('totalElements', totalElements);
    fixture.detectChanges();
  }

  const boton = (texto: string) =>
    [...fixture.nativeElement.querySelectorAll('button')].find((b: HTMLButtonElement) =>
      b.textContent?.includes(texto),
    ) as HTMLButtonElement;

  it('en la primera página deshabilita Anterior y Siguiente emite 1', () => {
    render(0, 3);
    const emitidos: number[] = [];
    fixture.componentInstance.pageChange.subscribe((p) => emitidos.push(p));

    expect(boton('Anterior').disabled).toBe(true);
    boton('Siguiente').click();
    expect(emitidos).toEqual([1]);
  });

  it('en la última página deshabilita Siguiente y Anterior emite la página previa', () => {
    render(2, 3);
    const emitidos: number[] = [];
    fixture.componentInstance.pageChange.subscribe((p) => emitidos.push(p));

    expect(boton('Siguiente').disabled).toBe(true);
    boton('Anterior').click();
    expect(emitidos).toEqual([1]);
  });

  it('muestra página actual (base 1) y total de registros', () => {
    render(1, 3, 25);
    expect(fixture.nativeElement.textContent).toContain('Página 2 de 3');
    expect(fixture.nativeElement.textContent).toContain('25 registros');
  });
});
