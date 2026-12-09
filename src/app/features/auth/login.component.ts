import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../../core/services/session.service';

@Component({
  selector: 'glow-login',
  standalone: true,
  template: `
    <section>
      <h1>Sign in</h1>
      <p>Continue with an in-memory demo session.</p>
      <button type="button" (click)="signInAsDemo()">Continue with demo</button>
    </section>
  `
})
export class LoginComponent {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);

  signInAsDemo(): void {
    this.session.isAuthenticated.set(true);
    void this.router.navigate(['/catalog']);
  }
}