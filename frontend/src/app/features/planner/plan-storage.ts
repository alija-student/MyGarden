import { Injectable } from '@angular/core';
import { PlacedObject } from './plan-model';

/**
 * Saves a garden's plan in the browser (localStorage), one entry per garden.
 * Prototype: the plan stays on this computer. Saving in the database follows with user accounts
 * in Sprint 2; only this class has to change then.
 */
@Injectable({ providedIn: 'root' })
export class PlanStorage {
  private keyFor(gardenId: string): string {
    return `mygarden.plan.${gardenId}`;
  }

  load(gardenId: string): PlacedObject[] {
    try {
      const saved = JSON.parse(localStorage.getItem(this.keyFor(gardenId)) ?? '{}');
      return Array.isArray(saved.objects) ? saved.objects : [];
    } catch {
      return [];
    }
  }

  save(gardenId: string, objects: PlacedObject[]): void {
    localStorage.setItem(this.keyFor(gardenId), JSON.stringify({ version: 1, objects }));
  }
}
