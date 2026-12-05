import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExperienciaEnCursoComponent } from './experiencia-en-curso.component';

describe('ExperienciaEnCursoComponent', () => {
  let component: ExperienciaEnCursoComponent;
  let fixture: ComponentFixture<ExperienciaEnCursoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ExperienciaEnCursoComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExperienciaEnCursoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
