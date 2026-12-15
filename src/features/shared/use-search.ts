"use client";
import { useCallback, useEffect, useRef, useState } from "react";
export const SEARCH_DEBOUNCE_MS = 350;
/** Apply the latest search only after typing has paused for the full interval. */
export function useSearch() {
  const [search, setRaw] = useState("");
  const [term, setTerm] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const setSearch = useCallback((value: string) => {
    setRaw(value);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      setTerm(value.trim());
    }, SEARCH_DEBOUNCE_MS);
  }, []);
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );
  return { search, setSearch, term };
}
export function useTablePage(search: string) {
  const [state, setState] = useState({ search, page: 1, pageSize: 10 });
  if (state.search !== search) setState({ ...state, search, page: 1 });
  const page = state.search === search ? state.page : 1;
  const onChange = (next: number, size: number) =>
    setState({
      search,
      page: size !== state.pageSize ? 1 : next,
      pageSize: size,
    });
  return { page, pageSize: state.pageSize, onChange };
}
