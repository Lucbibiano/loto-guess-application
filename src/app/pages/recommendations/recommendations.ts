import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Recommendation } from '../../models/recommendation';
import { ApiService } from '../../services/api';
import { ModalComponent } from '../../shared/modal/modal';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

@Component({
  standalone: true,
  selector: 'app-recommendations',
  styleUrl: './recommendations.scss',
  imports: [
    CommonModule,
    ModalComponent,
    ModalComponent,
    MatButtonModule,
    MatIconModule,
    FormsModule,
    MatSlideToggleModule,
  ],
  templateUrl: './recommendations.html',
})
export class RecommendationsComponent {
  recommendations: Recommendation[] = [];
  loadingScreen = false;
  generating = false;
  generatingAI = false;
  generatingTurboAI = false;
  generatedBy = '';
  updatingContests = false;
  contestsUpToDate = false;
  generated: any = null;
  showModal = false;
  showContestModal = false;
  savingContest = false;
  isMultiple = false;
  saving = false;
  contest = '';
  contestId: number | null = null;
  error = '';
  latestContestNumber: number | null = null;
  toast: { type: string; text: string } | null = null;

  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {
    this.load();
  }

  private triggerUIUpdate() {
    try {
      this.cdr.markForCheck();
      this.cdr.detectChanges();
    } catch {
      console.warn('Failed to trigger UI update');
    }
  }

  private getReccomendations(): void {
    this.api.getRecommendations().subscribe({
      next: (r) => {
        this.recommendations = r || [];
      },
      error: () => {
        this.showToast('error', 'Falha ao carregar recomendações');
      },
      complete: () => {
        this.loadingScreen = false;
        this.triggerUIUpdate();
      },
    });
  }

  private load() {
    this.loadingScreen = true;
    if (!this.contestsUpToDate) {
      this.updateContests();
    }
    this.getReccomendations();
  }

  private showToast(type: string, text: string) {
    this.toast = { type, text };
    setTimeout(() => {
      this.toast = null;
      this.triggerUIUpdate();
    }, 2000);
  }

  generate(turboMode = false) {
    if (turboMode) {
      this.generatingTurboAI = true;
    } else {
      this.generatingAI = true;
    }

    this.generated = null;

    this.api.generateRecommendation(turboMode ? false : this.isMultiple, turboMode).subscribe({
      next: (res) => {
        this.generated = res;
        this.showModal = true;
      },
      error: () => this.showToast('error', 'Falha ao gerar a recomendação.'),
      complete: () => {
        this.generatingAI = false;
        this.generatingTurboAI = false;
        this.generatedBy = turboMode ? 'IA Turbo' : 'IA';
        this.triggerUIUpdate();
      },
    });
  }

  generateLogic() {
    this.generating = true;
    this.generated = null;
    this.api.generateRecommendationLogic().subscribe({
      next: (res) => {
        const payload = res?.numeros ? res : res?.recommendation || res;
        this.generated = payload;
        this.showModal = true;
      },
      error: () => this.showToast('error', 'Falha ao gerar a recomendação.'),
      complete: () => {
        this.generating = false;
        this.generatedBy = 'Lógica Estatistica';
        this.triggerUIUpdate();
      },
    });
  }

  updateContests(): void {
    this.updatingContests = true;
    this.api.fetchContests().subscribe({
      next: (res) => {
        this.latestContestNumber = res.totalStored ? res.totalStored : null;
        this.showToast('success', 'Concursos atualizados');
      },
      error: () => this.showToast('error', 'Falha ao atualizar concursos'),
      complete: () => {
        this.updatingContests = false;
        this.contestsUpToDate = true;
        this.triggerUIUpdate();
      },
    });
  }

  deleteRecommendation(id: number | undefined) {
    this.api.deleteRecommendation(id || 0).subscribe({
      next: () => {
        this.showToast('success', 'Recomendação deletada com sucesso');
        this.load();
      },
      error: () => this.showToast('error', 'Falha ao deletar recomendação'),
    });
  }

  editContest(id: number | undefined) {
    this.contestId = id || null;
    this.showContestModal = true;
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
    if (!Array.isArray(this.generated) || this.generated.length === 0) {
      return;
    }

    const requests = this.generated.map((gen) => {
      const nums = this.normalizeNumbers(gen.numeros);
      const uniques = Array.from(new Set(nums));

      if (uniques.length !== 15) {
        throw new Error('Recomendação deve ter 15 números únicos');
      }

      const payload: Recommendation = {
        numeros: uniques.sort((a, b) => a - b),
        justificativa: (gen.justificativa || 'Gerado via IA').toString().slice(0, 200),
        fonte: this.generatedBy,
      };

      return this.api.saveRecommendation(payload);
    });

    this.saving = true;

    forkJoin(requests).subscribe({
      next: () => {
        this.showModal = false;
        this.generated = null;
        this.showToast('success', 'Recomendações salvas com sucesso');
        this.load();
      },
      error: (err) => {
        this.showToast('error', 'Falha ao salvar uma ou mais recomendações');
      },
      complete: () => {
        this.saving = false;
      },
    });
  }

  saveContest() {
    this.savingContest = true;

    const payload: Recommendation = {
      concurso_jogado: this.contest,
      id: this.contestId || undefined,
    };

    this.api.updateRecommendation(payload).subscribe({
      next: () => {
        this.showContestModal = false;
        this.showToast('success', 'Concurso salvo com sucesso');
        this.load();
      },
      error: () => this.showToast('error', 'Falha ao salvar o concurso'),
      complete: () => {
        this.savingContest = false;
        this.contestId = null;
        this.contest = '';
      },
    });
  }

  hasDuplicateSequenceNotPlayed(
    current: number[] | string | undefined,
    currentId: number | undefined,
    currentContestPlayed: string | null | undefined,
    all: { id?: number; numeros?: number[] | string; concurso_jogado?: string | null }[]
  ): boolean {
    if (currentContestPlayed) return false;

    if (!current || !Array.isArray(current)) return false;

    const normalize = (nums: number[]) =>
      nums
        .slice()
        .sort((a, b) => a - b)
        .join(',');

    const currentKey = normalize(current);

    return all.some(
      (r) =>
        r.id !== currentId &&
        Array.isArray(r.numeros) &&
        normalize(r.numeros) === currentKey &&
        !r.concurso_jogado
    );
  }

  findedNumber(number: number, recommendation: any): boolean {
    if (!recommendation.acertos) return false;

    if (recommendation.acertos.includes(number)) {
      return true;
    }
    return false;
  }

  isWin(total_acerto: number | undefined): boolean {
    if (total_acerto && total_acerto >= 11) {
      return true;
    }
    return false;
  }

  closeModal() {
    this.showModal = false;
    this.showContestModal = false;
    this.generated = null;
  }

  logout() {
    localStorage.removeItem('lg_token');
    localStorage.removeItem('lg_logged_in');
    window.location.href = '/login';
  }
}
