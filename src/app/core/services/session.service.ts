import { Injectable, signal } from "@angular/core";
import { AllergenCategory } from "../models/product.model";

@Injectable({ providedIn: "root" })
export class SessionService {
  readonly isAuthenticated = signal(false);
  readonly excludedAllergens = signal<AllergenCategory[]>([]);
}
