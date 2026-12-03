import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import { MENU_ROUTES, STUDENTS_ROUTES } from "../../routes";
import {
  buildStudentNameMap,
  clearReportOptionsCache,
  extractCourses,
  extractSemesters,
  formatSubjectLabel,
  useReportOptions,
  useReportSubjects,
} from "./useReportOptions";

jest.mock("axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe("useReportOptions helpers and hooks", () => {
  beforeEach(() => {
    clearReportOptionsCache();
    jest.clearAllMocks();
  });

  test("extractCourses merges active subject courses and student courses without ALL or N/A", () => {
    const students = [
      { StudentID: "1001", Course: "BCA", Sem: "1" },
      { StudentID: "1002", Course: " +2 ", Sem: "1" },
      { StudentID: "1003", Course: "N/A", Sem: "1" },
    ];
    const subjects = [
      { Course: "BSc. DS", Semester: "1", Subject: "Python", Status: "Active" },
      { Course: "ALL", Semester: "ALL", Subject: "General", Status: "Active" },
      { Course: "OldCourse", Semester: "1", Subject: "Legacy", Status: "Inactive" },
    ];

    expect(extractCourses(students, subjects)).toEqual(["+2", "BCA", "BSc. DS"]);
  });

  test("extractSemesters filters by selected course and falls back to all semesters", () => {
    const students = [
      { StudentID: "1001", Course: "+2", Sem: "1" },
      { StudentID: "1002", Course: "+2", Sem: "2" },
      { StudentID: "1003", Course: "BCA", Sem: "5" },
    ];
    const subjects = [
      { Course: "BCA", Semester: "3", Subject: "DBMS", Status: "Active" },
      { Course: "ALL", Semester: "ALL", Subject: "Aptitude", Status: "Active" },
    ];

    expect(extractSemesters(students, subjects, "+2")).toEqual(["1", "2"]);
    expect(extractSemesters(students, subjects, "BCA")).toEqual(["3", "5"]);
    expect(extractSemesters(students, subjects, "Unknown")).toEqual(["1", "2", "3", "5"]);
  });

  test("buildStudentNameMap lowercases StudentID keys", () => {
    const map = buildStudentNameMap([
      { StudentID: "LIT1001", CandidateName: "Asha" },
    ]);
    expect(map).toEqual({ lit1001: "Asha" });
  });

  test("formatSubjectLabel omits parentheses when SubjectCode is empty, whitespace, or dash", () => {
    expect(formatSubjectLabel("Web Design / Frontend", "")).toBe("Web Design / Frontend");
    expect(formatSubjectLabel("Web Design / Frontend", "   ")).toBe("Web Design / Frontend");
    expect(formatSubjectLabel("Web Design / Frontend", null)).toBe("Web Design / Frontend");
    expect(formatSubjectLabel("Web Design / Frontend", "-")).toBe("Web Design / Frontend");
    expect(formatSubjectLabel("Math", "M101")).toBe("Math (M101)");
  });

  test("useReportOptions loads courses/semesters once and useReportSubjects encodes +2", async () => {
    axios.get.mockImplementation((url) => {
      if (url === STUDENTS_ROUTES.GET_STUDENT) {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              { StudentID: "S1", CandidateName: "Riya", Course: "+2", Sem: "1" },
              { StudentID: "S2", CandidateName: "Aman", Course: "BCA", Sem: "4" },
            ],
          },
        });
      }
      if (url === MENU_ROUTES.SUBJECTS_LIST) {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              { Course: "+2", Semester: "2", Subject: "Math", Status: "Active" },
              { Course: "BSc. DS", Semester: "1", Subject: "Stats", Status: "Active" },
            ],
          },
        });
      }
      if (url.startsWith(MENU_ROUTES.SUBJECTS)) {
        return Promise.resolve({
          data: {
            success: true,
            data: [{ Subject: "Math", SubjectCode: "M101" }],
          },
        });
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });

    function Probe({ course, sem }) {
      const { courses, semesters } = useReportOptions(course);
      const { subjectsList } = useReportSubjects(course, sem);
      return (
        <div>
          <span data-testid="courses">{courses.join(",")}</span>
          <span data-testid="semesters">{semesters.join(",")}</span>
          <span data-testid="subjects">
            {subjectsList.map((s) => s.Subject).join(",")}
          </span>
        </div>
      );
    }

    render(<Probe course="+2" sem="1" />);

    await waitFor(() => {
      expect(screen.getByTestId("subjects")).toHaveTextContent("Math");
    });

    expect(screen.getByTestId("courses")).toHaveTextContent("+2,BCA,BSc. DS");
    expect(screen.getByTestId("semesters")).toHaveTextContent("1,2");

    expect(axios.get).toHaveBeenCalledWith(
      `${MENU_ROUTES.SUBJECTS}?Course=%2B2&Sem=1`,
    );
  });
});
