import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlanificadasComponent } from './planificadas.component';

describe('PlanificadasComponent', () => {
  let component: PlanificadasComponent;
  let fixture: ComponentFixture<PlanificadasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ PlanificadasComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlanificadasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
