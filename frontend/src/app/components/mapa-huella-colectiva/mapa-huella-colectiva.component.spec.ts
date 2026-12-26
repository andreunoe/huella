import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MapaHuellaColectivaComponent } from './mapa-huella-colectiva.component';

describe('MapaHuellaColectivaComponent', () => {
  let component: MapaHuellaColectivaComponent;
  let fixture: ComponentFixture<MapaHuellaColectivaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ MapaHuellaColectivaComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MapaHuellaColectivaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
