import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment.development';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly url = environment.supabaseUrl;
  readonly anonKey = environment.supabaseAnonKey;

  get isConfigured(): boolean {
    return !this.url.includes('your-project') && !this.anonKey.includes('your-supabase');
  }
}