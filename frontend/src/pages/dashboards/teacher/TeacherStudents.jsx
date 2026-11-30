import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import API from "../../../utils/api";

const TeacherStudents = () => {
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedClass, setSelectedClass] = useState(searchParams.get("class") || "All");

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await API.get("/teacher/students");
      setStudents(res.data.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load students.");
    } finally {
      setLoading(false);
    }
  };

  const classTabs = useMemo(() => {
    const unique = [...new Set(students.map((s) => s.class))].sort();
    return ["All", ...unique];
  }, [students]);

  const filteredStudents =
    selectedClass === "All" ? students : students.filter((s) => s.class === selectedClass);

  const attendanceColor = (pct) => {
    if (pct >= 75) return "text-green-600";
    if (pct >= 50) return "text-yellow-600";
    return "text-red-500";
  };

  return (
    <div>
      <p className="text-gray-500 mb-6">
        {students.length} student{students.length !== 1 ? "s" : ""} across your assigned classes
      </p>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-300 text-red-700 px-5 py-4 rounded-xl text-sm font-medium">
          ⚠ {error}
        </div>
      )}

      {classTabs.length > 1 && (
        <div className="flex gap-2 mb-5 flex-wrap">
          {classTabs.map((cls) => (
            <button
              key={cls}
              onClick={() => setSelectedClass(cls)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                selectedClass === cls
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-gray-600 border border-gray-200 hover:border-indigo-300"
              }`}
            >
              {cls === "All" ? "All Classes" : `Class ${cls}`}
            </button>
          ))}
        </div>
      )}

      <div className="bg-white rounded-xl shadow overflow-hidden">
        {loading ? (
          <p className="p-6 text-gray-400">Loading students…</p>
        ) : filteredStudents.length === 0 ? (
          <p className="p-6 text-gray-400">No students found.</p>
        ) : (
          <table className="min-w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-4 text-left">Roll No</th>
                <th className="p-4 text-left">Name</th>
                <th className="p-4 text-left">Class</th>
                <th className="p-4 text-left">Parent</th>
                <th className="p-4 text-left">Attendance</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student._id} className="border-b hover:bg-gray-50 transition">
                  <td className="p-4">{student.rollNumber}</td>
                  <td className="p-4 font-medium">{student.name}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-md text-xs font-semibold">
                      {student.class}
                    </span>
                  </td>
                  <td className="p-4 text-gray-600">
                    {student.parents?.[0]?.name || "—"}
                    {student.parents?.[0]?.phone && (
                      <div className="text-xs text-gray-400">{student.parents[0].phone}</div>
                    )}
                  </td>
                  <td className={`p-4 font-semibold ${attendanceColor(student.stats?.attendancePercentage || 0)}`}>
                    {student.stats?.attendancePercentage ?? 0}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default TeacherStudents;