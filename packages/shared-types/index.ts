/** Single Source of Truth Shared Types for Web, Mobile (Android/iOS), and Desktop. */

export type UserRole = "farmer" | "ministry" | "bank" | "livestock";
export type LocaleCode = "uz" | "en" | "ru" | "ar";

export interface APIResponse<T> {
  ok: boolean;
  code: string;
  cached: boolean;
  timestamp_utc: string;
  data: T;
}

export interface AsyncJobTicket {
  job_id: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  task_type: string;
  created_at_utc: string;
  result?: Record<string, unknown> | null;
  error?: string | null;
}

export interface CouncilRequest {
  parcel_id: string;
  region: string;
  lat: number;
  lon: number;
  crop_type: string;
  area_ha: number;
  mode: "farmer" | "ministry" | "bank";
  proposed_substance?: string;
  proposed_dose_per_ha?: number;
  days_to_harvest?: number;
  use_llm?: boolean;
}

export interface UzbekVoicePayload {
  transcript_uz: string;
  district: string;
  farm_name: string;
}
