/* Dữ liệu cho trang Schedules.
   days: 1 = Thứ 2 ... 7 = Chủ nhật.
   Lớp học (classes) được trang tự trải ra thành các buổi từ "from" đến "to",
   bỏ qua ngày lễ type "off". Lớp học chỉ hiện khi người dùng chọn bộ lọc. */
window.SPEAKUP_DATA = {

  /* type: "off" = nghỉ chính thức, "obs" = ngày kỷ niệm (vẫn học).
     Hãy đối chiếu lại với thông báo nghỉ lễ chính thức của năm. */
  holidays: [
    { date: "2026-01-01", name: "New Year's Day", type: "off" },

    { date: "2026-02-14", name: "27 Tết", type: "off" },
    { date: "2026-02-15", name: "28 Tết", type: "off" },
    { date: "2026-02-16", name: "29 Tết", type: "off" },
    { date: "2026-02-17", name: "Mùng 1 Tết", type: "off" },
    { date: "2026-02-18", name: "Mùng 2 Tết", type: "off" },
    { date: "2026-02-19", name: "Mùng 3 Tết", type: "off" },
    { date: "2026-02-20", name: "Mùng 4 Tết", type: "off" },
    { date: "2026-02-21", name: "Mùng 5 Tết", type: "off" },
    { date: "2026-02-22", name: "Mùng 6 Tết", type: "off" },

    { date: "2026-04-26", name: "Giỗ Tổ Hùng Vương", type: "off" },
    { date: "2026-04-27", name: "Nghỉ bù Giỗ Tổ", type: "off" },
    { date: "2026-04-30", name: "Ngày Giải phóng miền Nam", type: "off" },
    { date: "2026-05-01", name: "Quốc tế Lao động", type: "off" },
    { date: "2026-09-01", name: "Nghỉ Quốc khánh", type: "off" },
    { date: "2026-09-02", name: "Quốc khánh", type: "off" },

    { date: "2026-12-25", name: "Christmas", type: "obs" },
    { date: "2027-01-01", name: "New Year's Day", type: "off" }
  ],

  courses: [
    { id: "c1", name: "English Communication", color: "#3978B8" },
    { id: "c2", name: "IELTS",                 color: "#27845B" },
    { id: "c3", name: "English for Kids",      color: "#D99A32" },
    { id: "c4", name: "Business English",      color: "#8B5CF6" }
  ],

  teachers: [
    { id: "t1", name: "Ms. Lan" },
    { id: "t2", name: "Mr. Nam" },
    { id: "t3", name: "Ms. Hoa" },
    { id: "t4", name: "Mr. Tuấn" }
  ],

  students: [
    { id: "s1",  name: "Nguyễn Minh Anh" },
    { id: "s2",  name: "Trần Quốc Bảo" },
    { id: "s3",  name: "Lê Thu Hà" },
    { id: "s4",  name: "Phạm Gia Huy" },
    { id: "s5",  name: "Võ Ngọc Linh" },
    { id: "s6",  name: "Đặng Hoàng Long" },
    { id: "s7",  name: "Bùi Khánh Ly" },
    { id: "s8",  name: "Hoàng Đức Minh" },
    { id: "s9",  name: "Ngô Bảo Châu" },
    { id: "s10", name: "Đỗ Anh Tuấn" }
  ],

  /* Trạng thái do trang tự tính theo giờ hiện tại (trừ "cancelled" khai báo ở lớp) */
  statuses: [
    { id: "upcoming",  name: "Upcoming" },
    { id: "ongoing",   name: "Ongoing" },
    { id: "completed", name: "Completed" },
    { id: "cancelled", name: "Cancelled" }
  ],

  /* Lớp học mẫu: mỗi lớp 60 phút. cancelled = danh sách ngày bị hủy */
  classes: [
    { code: "ENG-A1",   courseId: "c1", teacherId: "t1", days: [1, 3],    start: "18:00", duration: 60,
      room: "Online · Room 01", studentIds: ["s1", "s2", "s3"],
      from: "2026-11-02", to: "2027-01-29", cancelled: ["2026-12-23"] },

    { code: "ENG-B2",   courseId: "c1", teacherId: "t1", days: [2, 4],    start: "18:00", duration: 60,
      room: "Online · Room 02", studentIds: ["s2", "s4"],
      from: "2026-11-02", to: "2027-01-29" },

    { code: "ENG-A2",   courseId: "c1", teacherId: "t2", days: [6],       start: "14:00", duration: 60,
      room: "Online · Room 03", studentIds: ["s3", "s5"],
      from: "2026-11-02", to: "2027-01-29" },

    { code: "IELTS-05", courseId: "c2", teacherId: "t2", days: [1, 3],    start: "19:00", duration: 60,
      room: "Online · Room 04", studentIds: ["s4", "s5", "s6"],
      from: "2026-11-02", to: "2027-01-29" },

    { code: "KIDS-02",  courseId: "c3", teacherId: "t3", days: [6, 7],    start: "09:00", duration: 60,
      room: "Online · Room 05", studentIds: ["s9", "s10"],
      from: "2026-11-02", to: "2027-01-29" },

    { code: "KIDS-01",  courseId: "c3", teacherId: "t3", days: [3, 5],    start: "16:30", duration: 60,
      room: "Online · Room 06", studentIds: ["s9"],
      from: "2026-11-02", to: "2027-01-29" },

    { code: "BIZ-01",   courseId: "c4", teacherId: "t4", days: [2, 4],    start: "19:00", duration: 60,
      room: "Online · Room 07", studentIds: ["s7", "s8"],
      from: "2026-11-02", to: "2027-01-29" }
  ]
};