import {
  keepPreviousData,
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  Params,
  User,
  Tag,
  Trip,
  Budget,
  TripSummary,
  Overview,
  Page,
  Slice,
  Point,
} from "./types";
export const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 45000, retry: false, refetchOnWindowFocus: true },
    mutations: { retry: false },
  },
});
const owner = () => client.getQueryData<{ user: User }>(["me"])?.user.id;
const base = (import.meta.env.VITE_API_URL ?? "https://hackday-hackathon.onrender.com") + "/api";
export async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  key?: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(base + "/" + path, {
    method,
    credentials: "include",
    signal,
    headers: {
      "X-Time-Zone": zone,
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("auth/")) {
      client.clear();
      client.setQueryData(["me"], null);
    }
    throw new Error(data?.errors?.[0]?.msg || data?.message || "Unable to complete the request.");
  }
  return data;
}
export const useSession = () =>
  useQuery({
    queryKey: ["me"],
    refetchOnWindowFocus: "always",
    queryFn: () => request<{ user: User } | null>("me"),
  });
type Reads = {
  tags: Tag[];
  trips: Trip[];
  budgets: Budget[];
  transactions: Page;
  "analytics/overview": Overview;
  "analytics/tags": Slice[];
  "analytics/daily": Point[];
  "analytics/monthly": Point[];
};
export function useData<K extends keyof Reads>(resource: K, params: Params = {}, enabled = true) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value != null && value !== "") search.set(key, String(value));
  return useQuery<Reads[K]>({
    queryKey: [resource, params, zone, owner()],
    queryFn: ({ signal }) =>
      request<Reads[K]>(resource + "?" + search, "GET", undefined, undefined, signal),
    enabled,
    placeholderData: resource === "transactions" ? keepPreviousData : undefined,
  });
}
export const useSummary = (id: string) =>
  useQuery({
    queryKey: ["summary", id, zone, owner()],
    queryFn: () => request<TripSummary>("trips/" + id + "/summary"),
    enabled: !!id,
  });
type Resource = "transactions" | "tags" | "trips" | "budgets";
const affected: Record<Resource, string[]> = {
  transactions: [
    "transactions",
    "tags",
    "analytics/overview",
    "analytics/tags",
    "analytics/daily",
    "analytics/monthly",
    "summary",
    "budgets",
  ],
  tags: ["tags", "transactions", "analytics/tags"],
  budgets: ["budgets"],
  trips: [
    "trips",
    "transactions",
    "summary",
    "budgets",
    "analytics/overview",
    "analytics/daily",
    "analytics/monthly",
    "analytics/tags",
  ],
};
export function useWrite<T = { id: string }>(resource: Resource, done: (result: T) => void) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      method,
      body,
      key,
    }: {
      id?: string;
      method?: string;
      body?: unknown;
      key?: string;
    }) => request<T>(resource + (id ? "/" + id : ""), method ?? (id ? "PATCH" : "POST"), body, key),
    onSuccess: (result) => {
      void cache.invalidateQueries({
        predicate: (q) => affected[resource].includes(String(q.queryKey[0])),
      });
      done(result);
    },
  });
}
