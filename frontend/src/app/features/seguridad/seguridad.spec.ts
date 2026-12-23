import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SeguridadService } from './seguridad.service';
import { UsuarioFormComponent } from './usuario-form/usuario-form.component';
import { PerfilFormComponent } from './perfil-form/perfil-form.component';

describe('SeguridadService', () => {
  let service: SeguridadService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SeguridadService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listarUsuarios devuelve los usuarios y el id del usuario logueado', () => {
    let res: unknown;
    service.listarUsuarios().subscribe((r) => (res = r));
    http.expectOne('/usuarios/api/listar').flush({ success: true, data: [], currentUserId: 1 });
    expect(res).toEqual({ usuarios: [], actualId: 1 });
  });

  it('guardarUsuario hace POST /usuarios/api/guardar y devuelve "usuario"', () => {
    let res: unknown;
    service.guardarUsuario({ nombre: 'Ana', usuario: 'ana', correo: 'a@b.pe', estado: true, perfilId: 2, clave: 'secreta' }).subscribe((r) => (res = r));
    const req = http.expectOne('/usuarios/api/guardar');
    expect(req.request.method).toBe('POST');
    req.flush({ success: true, usuario: { id: 7 } });
    expect(res).toEqual({ id: 7 });
  });

  it('guardarPerfil envía los ids de las opciones marcadas', () => {
    service.guardarPerfil({ nombre: 'Vendedor', descripcion: null, estado: true, opciones: [1, 7] }).subscribe();
    const req = http.expectOne('/perfiles/api/guardar');
    expect(req.request.body.opciones).toEqual([1, 7]);
    req.flush({ success: true, perfil: { id: 4 } });
  });
});

describe('Formularios de usuario y perfil', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('la contraseña es obligatoria al crear y opcional al editar', () => {
    const f = TestBed.createComponent(UsuarioFormComponent);
    f.componentRef.setInput('open', true);
    f.detectChanges();
    expect(f.componentInstance.form.controls.clave.hasError('required')).toBe(true);

    f.componentRef.setInput('usuario', { id: 1, nombre: 'Ana', usuario: 'ana', correo: 'a@b.pe', estado: 1, perfil: null });
    f.detectChanges();
    expect(f.componentInstance.form.controls.clave.hasError('required')).toBe(false);
  });

  it('valida el formato del correo', () => {
    const f = TestBed.createComponent(UsuarioFormComponent);
    f.componentRef.setInput('open', true);
    f.detectChanges();
    f.componentInstance.form.controls.correo.setValue('no-es-correo');
    expect(f.componentInstance.form.controls.correo.hasError('email')).toBe(true);
  });

  it('un perfil sin módulos marcados no se envía', () => {
    const f = TestBed.createComponent(PerfilFormComponent);
    f.componentRef.setInput('open', true);
    f.detectChanges();
    const c = f.componentInstance;
    c.form.setValue({ nombre: 'Vendedor', descripcion: '' });
    c.guardar();
    TestBed.inject(HttpTestingController).expectNone('/perfiles/api/guardar');
    c.alternar(1);
    expect(c.seleccion().has(1)).toBe(true);
  });
});
