type Boot = {
  generation: number;
  status: "waiting" | "ready" | "failed";
  retried: boolean;
};
type Event = { generation: number; type: "ready" | "failure" | "timeout" | "retry" };

export const initialBoot: Boot = { generation: 0, status: "waiting", retried: false };

export function mapBoot(state: Boot, event: Event): Boot {
  if (state.generation !== event.generation) return state;
  if (state.status === "failed") {
    return event.type === "retry" ? { ...initialBoot, generation: state.generation + 1 } : state;
  }
  if (event.type === "ready") return { ...state, status: "ready", retried: false };
  if (event.type === "retry" || (event.type === "timeout" && state.status === "ready")) return state;
  if (state.retried) return { ...state, status: "failed" };
  return { generation: state.generation + 1, status: "waiting", retried: true };
}
