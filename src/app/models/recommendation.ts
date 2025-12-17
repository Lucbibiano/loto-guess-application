export interface Recommendation {
  id?: number;
  numeros?: number[] | string;
  justificativa?: string;
  created_at?: string;
  fonte?: string;
  concurso_jogado?: string;
}
