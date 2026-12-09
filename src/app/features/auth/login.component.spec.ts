import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SessionService } from '../../core/services/session.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('starts a demo session and navigates to the catalog', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const session = TestBed.inject(SessionService);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.signInAsDemo();

    expect(session.isAuthenticated()).toBe(true);
    expect(router.navigate).toHaveBeenCalledWith(['/catalog']);
  });
});
