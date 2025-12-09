import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Recommendation } from '../models/recommendation';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private base = '';

  constructor(private http: HttpClient) {}

  login(password: string): Observable<any> {
    return this.http.post(`${this.base}/auth/login`, { password });
  }

  getRecommendations(): Observable<Recommendation[]> {
    const headers = this.authHeader();
    return this.http.get<Recommendation[]>(`${this.base}/recommendations`, { headers });
  }

  saveRecommendation(payload: Recommendation): Observable<any> {
    const headers = this.authHeader();
    return this.http.post(`${this.base}/recommendations`, payload, { headers });
  }

  generateRecommendation(): Observable<any> {
    const headers = this.authHeader();
    return this.http.post(`${this.base}/generate/guess-with-ia`, {}, { headers });
  }

  fetchContests(): Observable<any> {
    const headers = this.authHeader();
    return this.http.post(`${this.base}/contests/fetch-new`, {}, { headers });
  }

  private authHeader(): HttpHeaders {
    const token = localStorage.getItem('lg_token');
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
