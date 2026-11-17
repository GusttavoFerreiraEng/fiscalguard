"use client";

import { useEffect, useState } from "react";
import { ApiError, requestJson } from "./api";

type Query<T> = { data: T; error?: never } | { data?: never; error: ApiError };

export function useQuery<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; result: Query<T> }>();
  const key = `${attempt} ${path}`;

  useEffect(() => {
    const controller = new AbortController();
    requestJson<T>(path, { signal: controller.signal }).then(
      data => { if (!controller.signal.aborted) setState({ key, result: { data } }); },
      (error: ApiError) => { if (!controller.signal.aborted) setState({ key, result: { error } }); },
    );
    return () => controller.abort();
  }, [key, path]);

  return {
    data: state?.key === key ? state.result.data : undefined,
    error: state?.key === key ? state.result.error : undefined,
    retry: () => setAttempt(current => current + 1),
  };
}
