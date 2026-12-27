import { schoolSubjectModel } from "../../models/school/schoolSubject.model.js";

export const standardSchoolSubjects = [
  { code: "AR", nameAr: "اللغة العربية", nameEn: "Arabic" },
  { code: "EN", nameAr: "اللغة الإنجليزية", nameEn: "English" },
  { code: "CHEM", nameAr: "الكيمياء", nameEn: "Chemistry" },
  { code: "PHYS", nameAr: "الفيزياء", nameEn: "Physics" },
  { code: "ISL", nameAr: "التربية الإسلامية", nameEn: "Islamic Studies" },
  { code: "SOC", nameAr: "الدراسات الاجتماعية", nameEn: "Social Studies" },
  { code: "MUS", nameAr: "الموسيقى", nameEn: "Music" },
  { code: "PE", nameAr: "الألعاب الرياضية", nameEn: "Physical Education" },
  { code: "MATH", nameAr: "الرياضيات", nameEn: "Mathematics" },
  { code: "SCI", nameAr: "العلوم", nameEn: "Science" },
  { code: "BIO", nameAr: "الأحياء", nameEn: "Biology" },
];

export async function seedStandardSchoolSubjects() {
  const operations = standardSchoolSubjects.map(({ code, nameAr, nameEn }) => ({
    updateOne: {
      filter: { code },
      update: {
        $set: { nameAr, nameEn, active: true },
        $setOnInsert: { code, name: nameEn },
      },
      upsert: true,
    },
  }));
  await schoolSubjectModel.bulkWrite(operations, { ordered: false });
}
