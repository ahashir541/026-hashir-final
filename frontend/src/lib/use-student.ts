import { useEffect, useState } from "react";
import { api, messageOf, type Course, type Profile } from "./api";

const FRESH = 9 * 60_000;

/** Loads the courses and profile, and brings in new work from connected sources every ten minutes while the page is open. */
export function useStudent(guest: boolean, onSynced?: () => void) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    if (guest) return;
    let stopped = false, busy = false;
    async function refresh() {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const [p, list] = await Promise.all([api.profile(), api.courses()]);
        if (stopped) return;
        setProfile(p);
        setCourses(list);
        setProblem("");
        if ((p.calendar || p.classroom) && (!p.syncedAt || Date.now() - Date.parse(p.syncedAt) > FRESH)) {
          const result = await api.sync(), after = await api.courses();
          if (stopped) return;
          setProfile(result.profile);
          setCourses(after);
          setProblem(result.problems.join(" "));
          onSynced?.();
        }
      } catch (e) {
        if (!stopped) setProblem(messageOf(e));
      } finally {
        busy = false;
      }
    }
    refresh();
    const timer = setInterval(refresh, 10 * 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { stopped = true; clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [guest, onSynced]);

  return { courses, setCourses, profile, setProfile, problem };
}
