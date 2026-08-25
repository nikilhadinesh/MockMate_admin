// lib/interview-covers.ts
// Same cover list as the main MockMate app (constants/index.ts -> interviewCovers)
// duplicated here so the admin project doesn't need a cross-repo import.
// Images already live in the main app's /public/covers folder — this just
// picks a filename, the main app serves the actual image.

export const interviewCovers = [
  "/00.png",
  "/01.png",
  "/10.png",
  "/11.png",
  "/22.png",
  "/33.png",
  "/44.png",
  "/55.png",
  "/66.png",
  "/77.png",
  "/88.png",
  "/99.png",
  "/101.png",
];

export function getRandomInterviewCover() {
  const randomIndex = Math.floor(Math.random() * interviewCovers.length);
  return `/covers${interviewCovers[randomIndex]}`;
}