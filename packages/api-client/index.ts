/** Shared Resilient API Client for Web (Next.js), Mobile (Expo), and Desktop (Tauri). */

import type {
  APIResponse,
  AsyncJobTicket,
  CouncilRequest,
  UzbekVoicePayload,
} from "../shared-types";

export class AgroOSApiClient {
  constructor(
    private readonly baseUrl: string = "http://localhost:8080",
    private readonly timeoutMs: number = 15000
  ) {}

  private async request<T>(
    path: string,
    options: RequestInit = {},
    retries = 1
  ): Promise<APIResponse<T>> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await fetch(`${this.baseUrl}${path}`, {
          ...options,
          headers: {
            "Content-Type": "application/json",
            ...(options.headers || {}),
          },
          signal: controller.signal,
        });
        clearTimeout(timer);
        const json = (await res.json()) as APIResponse<T>;
        if (!res.ok) {
          throw new Error((json as unknown as { message?: string }).message || `HTTP ${res.status}`);
        }
        return json;
      } catch (err) {
        clearTimeout(timer);
        lastError = err;
      }
    }
    throw lastError;
  }

  runFullCouncil(payload: CouncilRequest) {
    return this.request<Record<string, unknown>>("/api/v1/deeptech/full-council", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  dispatchAsyncCouncil(payload: CouncilRequest) {
    return this.request<AsyncJobTicket>("/api/v1/jobs/council", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  getJobStatus(jobId: string) {
    return this.request<AsyncJobTicket>(`/api/v1/jobs/${jobId}`);
  }

  sendUzbekVoice(payload: UzbekVoicePayload) {
    return this.request<Record<string, unknown>>("/api/v1/uz/voice-assistant", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
}
