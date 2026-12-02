import { Injectable, signal } from "@angular/core";
import { Routine } from "../models/routine.model";

@Injectable({ providedIn: "root" })
export class RoutineStoreService {
  readonly routines = signal<Routine[]>([]);

  save(routine: Routine): void {
    this.routines.update((routines) => [...routines, routine]);
  }
}
