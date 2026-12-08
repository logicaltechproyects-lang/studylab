// paths/index.js — every learning path in StudyLab (the official map, agreed on 2026-12-07).
// Each path starts with built-in lessons; Claude adds more every day through the inbox (content.js).

import { WEB_PATH } from "./web.js";
import { STUDY_PATH } from "./study.js";
import { PROG_PATH, HW_PATH, NET_PATH, SEC_PATH } from "./cs.js";
import { TOOLS_PATH, MATH_PATH, AI_PATH, AUTO_PATH, ECON_PATH, ENG_PATH } from "./more.js";

export const PATHS = [
  STUDY_PATH, HW_PATH, NET_PATH, PROG_PATH, MATH_PATH, SEC_PATH, TOOLS_PATH, AI_PATH,
  WEB_PATH, AUTO_PATH, ECON_PATH, ENG_PATH,
];

export const getPath = (id) => PATHS.find((p) => p.id === id);
