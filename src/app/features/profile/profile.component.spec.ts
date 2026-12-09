import { TestBed } from '@angular/core/testing';
import { SessionService } from '../../core/services/session.service';
import { ProfileComponent } from './profile.component';

describe('ProfileComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
    }).compileComponents();
  });

  it('adds and removes allergen exclusions in the session', () => {
    const fixture = TestBed.createComponent(ProfileComponent);
    const session = TestBed.inject(SessionService);

    fixture.componentInstance.toggleAllergen('fragrance');
    expect(session.excludedAllergens()).toEqual(['fragrance']);

    fixture.componentInstance.toggleAllergen('fragrance');
    expect(session.excludedAllergens()).toEqual([]);
  });
});
