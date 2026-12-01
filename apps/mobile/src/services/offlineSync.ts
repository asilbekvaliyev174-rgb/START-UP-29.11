/** Offline-First Local Storage Queue & Auto-Sync Engine for Android & iOS. */

import AsyncStorage from "@react-native-async-storage/async-storage";

const QUEUE_KEY = "@agro_os_offline_queue_v1";
const GATEWAY_URL = "http://localhost:8080";

export interface OfflineAction {
  id: string;
  endpoint: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export async function enqueueOfflineAction(
  endpoint: string,
  payload: Record<string, unknown>
): Promise<number> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  const queue: OfflineAction[] = raw ? JSON.parse(raw) : [];
  queue.push({
    id: `ACT-${Date.now()}`,
    endpoint,
    payload,
    createdAt: new Date().toISOString(),
  });
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  return queue.length;
}

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  const queue: OfflineAction[] = raw ? JSON.parse(raw) : [];
  if (!queue.length) return { synced: 0, remaining: 0 };

  const remaining: OfflineAction[] = [];
  let synced = 0;
  for (const item of queue) {
    try {
      const res = await fetch(`${GATEWAY_URL}${item.endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload),
      });
      if (res.ok) synced += 1;
      else remaining.push(item);
    } catch {
      remaining.push(item);
    }
  }
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
}
