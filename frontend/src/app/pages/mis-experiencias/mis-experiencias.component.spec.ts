import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MisExperienciasComponent } from './mis-experiencias.component';

describe('MisExperienciasComponent', () => {
  let component: MisExperienciasComponent;
  let fixture: ComponentFixture<MisExperienciasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ MisExperienciasComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MisExperienciasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
