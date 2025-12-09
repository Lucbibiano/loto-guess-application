import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Recommendation } from '../../models/recommendation';
import { ApiService } from '../../services/api';
import { ModalComponent } from '../../shared/modal/modal';

@Component({
  standalone: true,
  selector: 'app-recommendations',
  imports: [CommonModule, ModalComponent],
  templateUrl: './recommendations.html',
})
export class RecommendationsComponent {
  recommendations: Recommendation[] = [];
  loading = false;
  generating = false;
  generated: any = null;
  showModal = false;
  saving = false;
  toast: { type: string; text: string } | null = null;

  constructor(private api: ApiService) {
    this.load();
  }

  load() {
    this.loading = true;
    this.api.getRecommendations().subscribe({
      next: (r) => (this.recommendations = r || []),
      error: () => (this.toast = { type: 'error', text: 'Falha ao carregar' }),
      complete: () => (this.loading = false),
    });
  }

  generate() {
    this.generating = true;
    this.generated = null;
    this.api.generateRecommendation().subscribe({
      next: (res) => {
        const payload = res?.numeros ? res : (res?.recommendation || res);
        this.generated = payload;
        this.showModal = true;
      },
      error: (err) => (this.toast = { type: 'error', text: err?.message || 'Erro gerar' }),
      complete: () => (this.generating = false),
    });
  }

  normalizeNumbers(raw: number[] | string | undefined | null): number[] {
    if (raw == null) return [];
    if (Array.isArray(raw)) {
      return raw.map((x) => Number(x)).filter((n) => !Number.isNaN(n));
    }
    // string path: accept "02 03 04", "02030405", "2,3,4"
    const s = String(raw).trim();
    if (!s) return [];
    // if contains separators, split
    if (/[,\s;]/.test(s)) {
      const tokens = s.split(/[\s,;]+/).filter(Boolean);
      const parsed = tokens.map((t) => Number(t)).filter((n) => !Number.isNaN(n));
      if (parsed.length) return parsed;
    }
    // if looks like concatenated digits and length even and >= 30 (15*2)
    const digits = s.replace(/\D/g, '');
    if (digits.length >= 30 && digits.length % 2 === 0) {
      const arr: number[] = [];
      for (let i = 0; i < digits.length; i += 2) {
        arr.push(Number(digits.substr(i, 2)));
      }
      return arr.filter((n) => !Number.isNaN(n));
    }
    // fallback: extract 1-2 digit groups
    const fallback = (s.match(/\d{1,2}/g) || []).map(Number).filter((n) => !Number.isNaN(n));
    return fallback;
  }

  formatNumbersForDisplay(raw: number[] | string | undefined | null): string {
    const arr = this.normalizeNumbers(raw);
    if (!arr.length) return '';
    return arr.map((n) => String(n).padStart(2, '0')).join(' - ');
  }

  async saveGenerated() {
    if (!this.generated?.numeros) {
      this.toast = { type: 'error', text: 'Nada a salvar' };
      return;
    }

    const nums = this.normalizeNumbers(this.generated.numeros);
    const uniques = Array.from(new Set(nums));
    if (uniques.length !== 15) {
      this.toast = { type: 'error', text: 'Recomendação deve ter 15 números únicos' };
      return;
    }

    const payload: Recommendation = {
      numeros: uniques.sort((a, b) => a - b),
      justificativa: (this.generated.justificativa || 'Gerado via IA').toString().slice(0, 200)
    };

    this.saving = true;
    this.api.saveRecommendation(payload).subscribe({
      next: () => {
        this.showModal = false;
        this.generated = null;
        this.toast = { type: 'success', text: 'Recomendação salva' };
        this.load();
      },
      error: (err) => (this.toast = { type: 'error', text: err?.message || 'Falha ao salvar' }),
      complete: () => (this.saving = false),
    });
  }

  closeModal() {
    this.showModal = false;
    this.generated = null;
  }

  logout() {
    localStorage.removeItem('lg_token');
    localStorage.removeItem('lg_logged_in');
    window.location.href = '/login';
  }
}
