import { useState, useEffect, useMemo, useRef } from "react";
import axios from "axios";
import { MENU_ROUTES, STUDENTS_ROUTES } from "../../routes";

let cachedMetadata = null;
let inFlightMetadataPromise = null;

/**
 * Clears cached students/subjects metadata (useful in tests).
 */
export function clearReportOptionsCache() {
  cachedMetadata = null;
  inFlightMetadataPromise = null;
}

export function normalizeCourseValue(value) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (lower === "all" || lower === "n/a") return "";
  return trimmed;
}

export function normalizeSemesterValue(value) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return "";
  if (trimmed.toLowerCase() === "all") return "";
  return trimmed;
}

function isSubjectActive(subjectRow) {
  if (!subjectRow || subjectRow.Status === undefined || subjectRow.Status === null) {
    return true;
  }
  return String(subjectRow.Status).trim().toLowerCase() === "active";
}

function compareSemesters(a, b) {
  const numA = Number(a);
  const numB = Number(b);
  if (Number.isFinite(numA) && Number.isFinite(numB)) {
    return numA - numB;
  }
  return String(a).localeCompare(String(b));
}

export function extractCourses(students = [], subjects = []) {
  const courseSet = new Set();

  students.forEach((student) => {
    const course = normalizeCourseValue(student?.Course);
    if (course) courseSet.add(course);
  });

  subjects.forEach((subject) => {
    if (!isSubjectActive(subject)) return;
    const course = normalizeCourseValue(subject?.Course);
    if (course) courseSet.add(course);
  });

  return Array.from(courseSet).sort((a, b) => a.localeCompare(b));
}

export function extractSemesters(students = [], subjects = [], selectedCourse = "") {
  const targetCourse = normalizeCourseValue(selectedCourse);
  const courseSpecific = new Set();
  const allSemesters = new Set();

  students.forEach((student) => {
    const sem = normalizeSemesterValue(student?.Sem ?? student?.Semester);
    if (!sem) return;
    allSemesters.add(sem);
    if (targetCourse && normalizeCourseValue(student?.Course) === targetCourse) {
      courseSpecific.add(sem);
    }
  });

  subjects.forEach((subject) => {
    if (!isSubjectActive(subject)) return;
    const sem = normalizeSemesterValue(subject?.Semester ?? subject?.Sem);
    if (!sem) return;
    allSemesters.add(sem);
    if (targetCourse && normalizeCourseValue(subject?.Course) === targetCourse) {
      courseSpecific.add(sem);
    }
  });

  const sourceSet =
    targetCourse && courseSpecific.size > 0 ? courseSpecific : allSemesters;

  return Array.from(sourceSet).sort(compareSemesters);
}

export function buildStudentNameMap(students = []) {
  const map = {};
  students.forEach((student) => {
    if (student?.StudentID !== undefined && student?.StudentID !== null) {
      map[String(student.StudentID).toLowerCase()] = student.CandidateName;
    }
  });
  return map;
}

/**
 * Formats a subject display label, omitting parentheses when SubjectCode is blank or "-".
 */
export function formatSubjectLabel(subject, subjectCode) {
  const name = String(subject ?? "").trim();
  const code = String(subjectCode ?? "").trim();
  if (!code || code === "-") {
    return name;
  }
  return `${name} (${code})`;
}

async function loadReportMetadata() {
  if (cachedMetadata) {
    return cachedMetadata;
  }

  if (!inFlightMetadataPromise) {
    inFlightMetadataPromise = Promise.allSettled([
      axios.get(STUDENTS_ROUTES.GET_STUDENT),
      axios.get(MENU_ROUTES.SUBJECTS_LIST),
    ]).then(([studentsRes, subjectsRes]) => {
      const studentsOk =
        studentsRes.status === "fulfilled" && studentsRes.value?.data?.success;
      const subjectsOk =
        subjectsRes.status === "fulfilled" && subjectsRes.value?.data?.success;

      const students = studentsOk && Array.isArray(studentsRes.value.data.data)
        ? studentsRes.value.data.data
        : [];
      const subjects = subjectsOk && Array.isArray(subjectsRes.value.data.data)
        ? subjectsRes.value.data.data
        : [];

      const result = { students, subjects };
      if (studentsOk || subjectsOk) {
        cachedMetadata = result;
      }
      inFlightMetadataPromise = null;
      return result;
    });
  }

  return inFlightMetadataPromise;
}

/**
 * Provides dynamic Course and Semester lists (plus a StudentID -> Name map)
 * sourced from StudentsMaster and SubjectsMaster APIs.
 */
export function useReportOptions(selectedCourse = "") {
  const [metadata, setMetadata] = useState(
    () => cachedMetadata || { students: [], subjects: [] },
  );
  const [optionsLoading, setOptionsLoading] = useState(!cachedMetadata);

  useEffect(() => {
    let cancelled = false;
    if (cachedMetadata) {
      setMetadata(cachedMetadata);
      setOptionsLoading(false);
      return;
    }

    setOptionsLoading(true);
    loadReportMetadata()
      .then((data) => {
        if (!cancelled) {
          setMetadata(data);
        }
      })
      .catch((err) => {
        console.error("Failed to load report filter options", err);
      })
      .finally(() => {
        if (!cancelled) {
          setOptionsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const courses = useMemo(
    () => extractCourses(metadata.students, metadata.subjects),
    [metadata.students, metadata.subjects],
  );

  const semesters = useMemo(
    () => extractSemesters(metadata.students, metadata.subjects, selectedCourse),
    [metadata.students, metadata.subjects, selectedCourse],
  );

  const studentMap = useMemo(
    () => buildStudentNameMap(metadata.students),
    [metadata.students],
  );

  return {
    courses,
    semesters,
    studentMap,
    optionsLoading,
  };
}

/**
 * Dynamically fetches active subjects for a given Course and Semester
 * from MENU_ROUTES.SUBJECTS using proper URL encoding.
 */
export function useReportSubjects(course, sem, { onNoSubjects, onError } = {}) {
  const [subjectsList, setSubjectsList] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const onNoSubjectsRef = useRef(onNoSubjects);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onNoSubjectsRef.current = onNoSubjects;
    onErrorRef.current = onError;
  }, [onNoSubjects, onError]);

  useEffect(() => {
    let cancelled = false;

    if (!course || !sem) {
      setSubjectsList([]);
      setSubjectsLoading(false);
      return;
    }

    const fetchSubjects = async () => {
      setSubjectsLoading(true);
      try {
        const url = `${MENU_ROUTES.SUBJECTS}?Course=${encodeURIComponent(
          course,
        )}&Sem=${encodeURIComponent(sem)}`;
        const { data: result } = await axios.get(url);

        if (cancelled) return;

        if (result?.success) {
          setSubjectsList(Array.isArray(result.data) ? result.data : []);
        } else {
          setSubjectsList([]);
          if (onNoSubjectsRef.current) {
            onNoSubjectsRef.current(result?.message || "No subjects found.");
          }
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to fetch subjects", error);
        setSubjectsList([]);
        if (onErrorRef.current) {
          onErrorRef.current(error);
        }
      } finally {
        if (!cancelled) {
          setSubjectsLoading(false);
        }
      }
    };

    fetchSubjects();

    return () => {
      cancelled = true;
    };
  }, [course, sem]);

  return { subjectsList, setSubjectsList, subjectsLoading };
}
