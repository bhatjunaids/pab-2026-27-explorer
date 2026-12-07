/* OUR FOCUS AREAS — the only file to edit when the list changes.

   Each area picks budget lines in one of two ways (or both):
     codes  national activity codes (the same code means the same thing in every state)
     pick   a rule on a line item: i.sub = sub component, i.sch = E elementary / S secondary / T teacher education
   A line may belong to one area only; the page refuses to load if two areas claim it.

   lastYear names the 2025-26 budget head(s) the area sits under. Last year's spending is
   published only for whole heads, so it is often wider than the area. "TE" = all recurring
   teacher-education money. Leave it out when no head is a fair match. */
"use strict";
const FLN_HEAD = {label: "FLN (materials, training, Balvatika)", subs: ["Foundational Literacy and Numeracy - FS"]};
const FOCUS = [
  {id: "bv", name: "Balvatika (pre-primary)", what: "Educators, kits, play material and furniture for pre-primary classes",
    codes: ["C6040", "C6039", "C6041", "C6042", "C6043"], lastYear: FLN_HEAD},
  {id: "tlm", name: "FLN learning materials", what: "Teaching-learning material and teacher handbooks, Balvatika to class 5",
    codes: ["C6777", "C6800", "C6778", "C3847"], lastYear: FLN_HEAD},
  {id: "flntrain", name: "FLN teacher training", what: "Training for teachers of classes 1 to 5",
    codes: ["C6779"], lastYear: FLN_HEAD},
  {id: "train68", name: "Teacher training, classes 6–8", what: "In-service training for upper-primary teachers, heads and resource persons",
    codes: ["C6996"], pick: i => i.sub === "Training for In-service Teacher and Head Teachers" && i.sch === "E",
    lastYear: {label: "In-service training (all classes)", subs: ["Training for In-service Teacher and Head Teachers"]}},
  {id: "mentor", name: "School mentoring (BRC / CRC)", what: "Block and cluster resource persons, their travel, meetings and materials",
    pick: i => i.sub === "Academic support through BRC/URC/CRC",
    lastYear: {label: "BRC / CRC support", subs: ["Academic support through BRC/URC/CRC"]}},
  {id: "books", name: "Textbooks, workbooks and library", what: "Free textbooks, workbooks and library books up to class 8",
    codes: ["C4512", "C6275"], pick: i => i.sub === "Free Textbooks" || (i.sub === "Library Grants" && i.sch === "E"),
    lastYear: {label: "Textbooks and library grants", subs: ["Free Textbooks", "Library Grants"]}},
  {id: "assess", name: "Assessment and remedial teaching", what: "Report cards (HPC), student assessments and remedial classes for 6–8",
    codes: ["C396", "C403", "C6052", "C6274", "C7131", "C7132", "C3161", "C1027", "C6944", "C7280"]},
  {id: "ict", name: "Smart classes and ICT labs", what: "New equipment and running costs in schools up to class 8",
    pick: i => i.sub === "ICT and Digital Initiatives" && i.sch === "E",
    lastYear: {label: "ICT and smart classes (all classes)", subs: ["ICT and Digital Initiatives"]}},
  {id: "tei", name: "DIETs and SCERT", what: "Faculty salaries, programmes, research and annual grants",
    pick: i => i.sch === "T" && i.code !== "C1027", lastYear: {label: "Teacher education (recurring)", subs: "TE"}},
  {id: "mon", name: "Monitoring and FLN project teams", what: "State and district FLN project units, UDISE+, child tracking, Vidya Samiksha Kendra",
    codes: ["C6049", "C6050"], pick: i => i.sub === "Monitoring Information System (MIS)",
    lastYear: {label: "Monitoring (MIS)", subs: ["Monitoring Information System (MIS)"]}},
];

/* What one unit costs, compared across states. Several codes = the same purchase under two codes.
   loose: the rate covers different things by state, so no "highest / lowest" label is shown. */
const RATES = [
  {name: "FLN learning material", unit: "per child, per year", codes: ["C6777", "C6800"]},
  {name: "FLN teacher training", unit: "per teacher; number of training days differs", codes: ["C6779"], loose: true},
  {name: "Balvatika, running section", unit: "per school; what it covers differs", codes: ["C6040"], loose: true},
  {name: "Cluster (CRC) coordinator", unit: "per person, per year", codes: ["C478"]},
  {name: "Block (BRC) resource person", unit: "average per post; some UP posts are paid for 6 months only", codes: ["C463"], loose: true},
  {name: "Remedial teaching, classes 6–8", unit: "per child, per year", codes: ["C403"]},
  {name: "New smart classes (up to class 8)", unit: "per school, for two classrooms", codes: ["C439"]},
];

/* Official component names in everyday words. */
const PLAIN = {
  "Quality Interventions": "Learning quality (FLN, ICT, training, school grants)",
  "Financial Support for Teachers": "Teacher salaries",
  "RTE Entitlements": "Textbooks, uniforms and RTE seats",
  "Access & Retention": "School buildings and access",
  "Gender & Equity": "Girls' hostels (KGBV) and safety",
  "Program Management": "Running the programme",
  "Skill Education": "Vocational education",
  "Teacher Education": "DIETs and SCERT",
  "Inclusive Education": "Children with special needs",
  "Sports & Physical Education": "Sports",
  "Monitoring of the Scheme": "Monitoring and data",
};
