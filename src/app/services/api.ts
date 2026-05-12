import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Recommendation } from '../models/recommendation';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private base = '/api';

  constructor(private http: HttpClient) {}

  login(password: string): Observable<any> {
    return this.http.post(`${this.base}/v1/auth/login`, { password });
  }

  getRecommendations(): Observable<Recommendation[]> {
    const headers = this.authHeader();
    return this.http.get<Recommendation[]>(`${this.base}/v1/recommendations`, { headers });
  }

  saveRecommendation(payload: Recommendation): Observable<any> {
    const headers = this.authHeader();
    return this.http.post(`${this.base}/v1/recommendations`, payload, { headers });
  }

  updateRecommendation(payload: Recommendation): Observable<any> {
    const headers = this.authHeader();
    return this.http.put(`${this.base}/v1/recommendations`, payload, { headers });
  }

  deleteRecommendation(deleteId: number): Observable<any> {
    const headers = this.authHeader();
    return this.http.delete(`${this.base}/v1/recommendations/${deleteId}`, { headers });
  }

  generateRecommendation(isMultiple: boolean, turboMode = false): Observable<any> {
    const headers = this.authHeader();
    return this.http.post(
      `${this.base}/v1/generate/guess-with-ia?multiple=${isMultiple}&mcp=true&turboMode=${turboMode}`,
      {},
      { headers }
    );
  }

  generateRecommendationLogic(): Observable<any> {
    const headers = this.authHeader();
    return this.http.post(`${this.base}/v1/generate/guess`, {}, { headers });
  }

  fetchContests(): Observable<any> {
    const headers = this.authHeader();
    return this.http.post(`${this.base}/v1/contests/fetch-new`, {}, { headers });
  }

  private authHeader(): HttpHeaders {
    if (localStorage.getItem('lg_token')) {
      return new HttpHeaders({ Authorization: `Bearer ${localStorage.getItem('lg_token')}` });
    } else {
      return new HttpHeaders();
    }
  }
}
