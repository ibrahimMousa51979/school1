import { schoolStageModel } from "../../models/school/schoolStage.model.js";

export const standardSchoolStages = [
  { name: "KG 1", code: "KG1", order: 1, description: "Kindergarten 1" },
  { name: "KG 2", code: "KG2", order: 2, description: "Kindergarten 2" },
  { name: "Grade 1", code: "GR1", order: 3, description: "Grade 1" },
  { name: "Grade 2", code: "GR2", order: 4, description: "Grade 2" },
  { name: "Grade 3", code: "GR3", order: 5, description: "Grade 3" },
  { name: "Grade 4", code: "GR4", order: 6, description: "Grade 4" },
  { name: "Grade 5", code: "GR5", order: 7, description: "Grade 5" },
  { name: "Grade 6", code: "GR6", order: 8, description: "Grade 6" },
  { name: "Grade 7", code: "GR7", order: 9, description: "Grade 7" },
  { name: "Grade 8", code: "GR8", order: 10, description: "Grade 8" },
  { name: "Grade 9", code: "GR9", order: 11, description: "Grade 9" },
  { name: "Grade 10", code: "GR10", order: 12, description: "Grade 10" },
  { name: "Grade 11", code: "GR11", order: 13, description: "Grade 11" },
  { name: "Grade 12", code: "GR12", order: 14, description: "Grade 12" },
];

export async function seedStandardSchoolStages() {
  const operations = standardSchoolStages.map(({ name, code, order, description }) => ({
    updateOne: {
      filter: { code },
      update: {
        $set: { name, code, order, description, active: true },
      },
      upsert: true,
    },
  }));
  await schoolStageModel.bulkWrite(operations, { ordered: false });
}
