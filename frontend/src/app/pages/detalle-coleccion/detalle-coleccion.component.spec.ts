import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetalleColeccionComponent } from './detalle-coleccion.component';

describe('DetalleColeccionComponent', () => {
  let component: DetalleColeccionComponent;
  let fixture: ComponentFixture<DetalleColeccionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ DetalleColeccionComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DetalleColeccionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
