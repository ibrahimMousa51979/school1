import api from "./axiosClient";

export const createSchoolRecord = async (kind, payload) => {
  const response = await api.post(`/school/${kind}`, payload);
  return response.data;
};

export async function getSchoolData(role) {
  const endpoints = {};
  const add = (...pairs) => pairs.forEach(([key, path]) => { endpoints[key] = path; });
  if (["admin", "school_admin"].includes(role)) {
    add(["dashboard", "dashboard"], ["stages", "stages"], ["classes", "classes"], ["students", "students"], ["guardians", "guardians"], ["subjects", "subjects"], ["staff", "staff"], ["assignments", "assignments"], ["timetable", "timetable"], ["exams", "exams"], ["marks", "marks"], ["attendance", "student-attendance"], ["attendanceSettings", "student-attendance/settings"], ["buses", "buses"], ["busRoutes", "bus-routes"], ["transportAssignments", "transport-assignments"], ["busTrips", "bus-trips"], ["busStaff", "bus-staff"], ["financeDashboard", "finance/dashboard"], ["invoices", "finance/invoices"], ["transactions", "finance/transactions"], ["visitors", "visitors"]);
    if (role === "admin") add(["admins", "admins"]);
  } else if (role === "vice_principal") {
    add(["dashboard", "dashboard"], ["stages", "stages"], ["classes", "classes"], ["students", "students"], ["guardians", "guardians"], ["subjects", "subjects"], ["staff", "staff"], ["assignments", "assignments"], ["timetable", "timetable"], ["exams", "exams"], ["marks", "marks"], ["attendance", "student-attendance"], ["attendanceSettings", "student-attendance/settings"], ["buses", "buses"], ["busRoutes", "bus-routes"], ["transportAssignments", "transport-assignments"], ["busTrips", "bus-trips"], ["busStaff", "bus-staff"], ["financeDashboard", "finance/dashboard"], ["invoices", "finance/invoices"], ["transactions", "finance/transactions"], ["visitors", "visitors"]);
  } else if (["teacher", "supervisor", "floor_supervisor"].includes(role)) {
    add(["classes", "classes"], ["students", "students"], ["subjects", "subjects"], ["timetable", "timetable"], ["exams", "exams"], ["marks", "marks"], ["attendance", "student-attendance"]);
  } else if (["transport_manager", "bus_supervisor", "driver"].includes(role)) {
    add(["buses", "buses"], ["busRoutes", "bus-routes"], ["transportAssignments", "transport-assignments"], ["busTrips", "bus-trips"]);
    if (role === "transport_manager") add(["busStaff", "bus-staff"], ["students", "students"]);
  } else if (["accountant", "accounting_manager"].includes(role)) {
    add(["financeDashboard", "finance/dashboard"], ["invoices", "finance/invoices"], ["transactions", "finance/transactions"], ["students", "students"]);
  } else if (["receptionist", "security"].includes(role)) {
    add(["visitors", "visitors"], ["students", "students"], ["attendance", "student-attendance"]);
  }

  const entries = Object.entries(endpoints);
  const settled = await Promise.allSettled(entries.map(([, path]) => api.get(`/school/${path}`)));
  const data = Object.fromEntries(entries.map(([key], index) => {
    const r = settled[index];
    return [key, r.status === "fulfilled" ? (r.value.data[key] ?? r.value.data) : []];
  }));
  data.timetable = Array.isArray(data.timetable) ? data.timetable : data.timetable?.entries || [];
  data.attendance = Array.isArray(data.attendance) ? data.attendance : data.attendance?.records || [];
  data.busRoutes = Array.isArray(data.busRoutes) ? data.busRoutes : data.busRoutes?.routes || [];
  data.transportAssignments = Array.isArray(data.transportAssignments) ? data.transportAssignments : data.transportAssignments?.assignments || [];
  data.busTrips = Array.isArray(data.busTrips) ? data.busTrips : data.busTrips?.events || [];
  data.visitors = Array.isArray(data.visitors) ? data.visitors : data.visitors?.visitors || [];
  const staff = data.staff || [];
  data.teachers = staff.filter((item) => item.role === "teacher");
  data.supervisors = staff.filter((item) => ["supervisor", "floor_supervisor"].includes(item.role));
  const busStaff = data.busStaff || {};
  data.drivers = busStaff.drivers || staff.filter((item) => item.role === "driver");
  data.busSupervisors = busStaff.supervisors || staff.filter((item) => item.role === "bus_supervisor");
  return data;
}

export async function checkOutVisitor(id, badgeReturned) {
  const { data } = await api.patch(`/school/visitors/${id}/check-out`, { badgeReturned });
  return data;
}
export async function recordInvoicePayment(id, payload) {
  const { data } = await api.post(`/school/finance/invoices/${id}/payments`, payload);
  return data;
}
export async function saveStudentMarks(payload) {
  const { data } = await api.post("/school/marks", payload);
  return data;
}
export async function saveAttendanceMethods(enabledMethods) {
  const { data } = await api.put("/school/student-attendance/settings", { enabledMethods });
  return data;
}

