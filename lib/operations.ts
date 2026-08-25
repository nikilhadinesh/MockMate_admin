import { db } from "./firebase-admin";
import { groqGenerateText, parseJsonFromModel } from "./groq-client";
import { getRandomInterviewCover } from "./interview-covers";

// ============================================================
// 🧹 SERIALIZATION HELPER — Firestore Timestamp fields (and any
// nested ones) sometimes sneak into docs. Deep-convert them to
// plain ISO strings so the data is safe to pass into client
// components / JSON.stringify without crashing.
// ============================================================
function serializeFirestoreValue(value: any): any {
  if (value === null || value === undefined) return value;

  // Firestore Admin Timestamp has a toDate() method
  if (typeof value?.toDate === "function") {
    return value.toDate().toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(serializeFirestoreValue);
  }

  if (typeof value === "object") {
    const out: Record<string, any> = {};
    for (const key of Object.keys(value)) {
      out[key] = serializeFirestoreValue(value[key]);
    }
    return out;
  }

  return value;
}

export function serializeDoc(id: string, data: FirebaseFirestore.DocumentData) {
  return { id, ...serializeFirestoreValue(data) };
}

// ============================================================
// 📚 COLLECTIONS BROWSER — machi ku "Firestore la irukra ella
// collections and data-um" admin panel la kaatanumnu venum.
// listCollections() Firestore project-la irukra ella top-level
// collections-um dynamic-ah eduthukum (bookmarks, feedback,
// interviews, notifications, purchases, robotSessions, users...),
// so puthu collection add aana kooda code maathanam venaam.
// ============================================================
export async function listAllCollections() {
  try {
    const collections = await db.listCollections();

    const withCounts = await Promise.all(
      collections.map(async (col) => {
        try {
          const countSnap = await col.count().get();
          return { name: col.id, count: countSnap.data().count };
        } catch {
          // count() aggregation fail aana (rare), 0-a fallback pannu
          return { name: col.id, count: 0 };
        }
      })
    );

    // Alphabetical order-la kaatrom, consistent-ah irukum
    return withCounts.sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    console.error("Error listing collections:", error);
    return [];
  }
}

// Generic doc fetcher — endha collection-um pass pannalam.
// createdAt field irundha adha vechu recent-first sort pandrom,
// illana natural Firestore order-la (doc id) fetch pandrom.
export async function getCollectionDocuments(collectionName: string, limit = 100) {
  try {
    const snapshot = await db
      .collection(collectionName)
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => serializeDoc(doc.id, doc.data()));
  } catch (error) {
    // Ella docs-layum "createdAt" field illana orderBy() fail aagalam
    // (some collections don't have it) — plain fetch-ku fallback pandrom.
    try {
      const snapshot = await db.collection(collectionName).limit(limit).get();
      return snapshot.docs.map((doc) => serializeDoc(doc.id, doc.data()));
    } catch (fallbackError) {
      console.error(`Error fetching collection "${collectionName}":`, fallbackError);
      return [];
    }
  }
}

// ============================================================
// ✏️ EDIT DOCUMENT — All Collections page-la irundhu direct-ah
// oru document oda fields edit panna ithu use pandrom. Value
// string-ah varum (form input-la irundhu), so JSON.parse pannitu
// try pandrom (number/boolean/array/object correct-ah save aaga),
// parse fail aana raw string-ah save pandrom.
// ============================================================
function coerceFieldValue(raw: string) {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    return raw; // plain string (e.g. "Frontend Developer") — JSON.parse fail aagum, adha as-is store pannu
  }
}

export async function updateDocumentField({
  collectionName,
  docId,
  fieldPath,
  rawValue,
}: {
  collectionName: string;
  docId: string;
  fieldPath: string;
  rawValue: string;
}) {
  try {
    if (!collectionName || !docId || !fieldPath) {
      return { success: false, error: "collectionName, docId and fieldPath are required" };
    }

    const value = coerceFieldValue(rawValue);
    await db.collection(collectionName).doc(docId).update({ [fieldPath]: value });

    return { success: true, value };
  } catch (error) {
    console.error("Error updating document field:", error);
    return { success: false, error: "Failed to update field" };
  }
}

// Full-document replace (used by the "Edit as JSON" mode) — merge:true
// pannurathunala kudukra fields mattum update aagum, mothama overwrite aagathu.
export async function updateDocumentFields({
  collectionName,
  docId,
  data,
}: {
  collectionName: string;
  docId: string;
  data: Record<string, any>;
}) {
  try {
    if (!collectionName || !docId) {
      return { success: false, error: "collectionName and docId are required" };
    }
    await db.collection(collectionName).doc(docId).set(data, { merge: true });
    return { success: true };
  } catch (error) {
    console.error("Error updating document:", error);
    return { success: false, error: "Failed to update document" };
  }
}

// ============================================================
// 📢 BROADCAST NOTIFICATIONS — same logic as main MockMate app's
// lib/actions/general.action.ts -> broadcastNotification()
// ============================================================
export async function broadcastNotification({
  title,
  message,
  type = "announcement",
}: {
  title: string;
  message: string;
  type?: "announcement" | "new_interview" | "offer" | "update";
}) {
  try {
    if (!title?.trim() || !message?.trim()) {
      return { success: false, error: "Title and message are required" };
    }

    const usersSnapshot = await db.collection("users").select().get();
    const userIds = usersSnapshot.docs.map((doc) => doc.id);

    if (userIds.length === 0) {
      return { success: false, error: "No users found to notify" };
    }

    const createdAt = new Date().toISOString();
    const CHUNK_SIZE = 450; // Firestore batch write hard limit is 500

    for (let i = 0; i < userIds.length; i += CHUNK_SIZE) {
      const batch = db.batch();
      const chunk = userIds.slice(i, i + CHUNK_SIZE);
      chunk.forEach((userId) => {
        const ref = db.collection("notifications").doc();
        batch.set(ref, {
          userId,
          title: title.trim(),
          message: message.trim(),
          type,
          read: false,
          createdAt,
        });
      });
      await batch.commit();
    }

    return { success: true, notifiedCount: userIds.length };
  } catch (error) {
    console.error("Error broadcasting notification:", error);
    return { success: false, error: "Failed to send broadcast notification" };
  }
}

// ============================================================
// 📊 DASHBOARD STATS — quick counts for the admin overview
// ============================================================
export async function getDashboardStats() {
  try {
    const [usersSnap, interviewsSnap, feedbackSnap, robotSnap] = await Promise.all([
      db.collection("users").count().get(),
      db.collection("interviews").count().get(),
      db.collection("feedback").count().get(),
      db.collection("robotSessions").count().get(),
    ]);

    return {
      success: true,
      totalUsers: usersSnap.data().count,
      totalInterviews: interviewsSnap.data().count,
      totalFeedback: feedbackSnap.data().count,
      totalRobotSessions: robotSnap.data().count,
    };
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return { success: false, totalUsers: 0, totalInterviews: 0, totalFeedback: 0, totalRobotSessions: 0 };
  }
}

// ============================================================
// 🗒️ RECENT INTERVIEWS — for the admin to review what's live
// ============================================================
export async function getRecentInterviews(limit = 20) {
  try {
    const snapshot = await db
      .collection("interviews")
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as any[];
  } catch (error) {
    console.error("Error fetching recent interviews:", error);
    return [];
  }
}

// ============================================================
// 🏢 COMPANY INTERVIEWS — indha "interviews" collection-la irukra
// role-based (company job) mock interviews mattum. Robot/govt
// interviews thani "robotSessions" collection-la irukku (see
// getRobotSessions() below) — rendume separate-ah kaatanumnu
// venum nu keta maari.
// ============================================================
export async function getCompanyInterviews(limit = 100) {
  try {
    const snapshot = await db
      .collection("interviews")
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();

    return snapshot.docs.map((doc) => serializeDoc(doc.id, doc.data()));
  } catch (error) {
    console.error("Error fetching company interviews:", error);
    return [];
  }
}

// ============================================================
// 🤖 ROBOT / GOVT INTERVIEWS — "robotSessions" collection.
// Already partially used by app/dashboard/robot-interview/history,
// exposing here too so it can sit next to getCompanyInterviews()
// for a unified "all interviews, split by kind" view if needed.
// ============================================================
export async function getRobotSessions(limit = 100) {
  try {
    const snapshot = await db
      .collection("robotSessions")
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();

    return snapshot.docs.map((doc) => serializeDoc(doc.id, doc.data()));
  } catch (error) {
    console.error("Error fetching robot sessions:", error);
    return [];
  }
}

// ============================================================
// ➕ CREATE COMPANY INTERVIEW — Admin oru specific company/role ku
// puthu mock interview add pannanumna ithu use pandrom. Question
// generation logic Ai_interviewer-main/app/api/vapi/generate/route.ts
// oda same pattern follow pandrom (same "interviews" doc shape),
// so main app-oda 100% compatible-ah irukum.
// ============================================================
const CREATE_INTERVIEW_SYSTEM_PROMPT = `You are an expert technical interviewer. You must output
your response ONLY as a valid JSON array of strings, no markdown fences, no preamble, no extra text.`;

export async function createCompanyInterview({
  role,
  companyName,
  type,
  level,
  techstack,
  amount = 8,
  isVisible = true,
  isPremium = false,
  coverImage,
  notifyUsers = true,
}: {
  role: string;
  companyName?: string;
  type: string; // "Technical" | "Behavioral" | "Mixed"
  level: string; // "Junior" | "Mid" | "Senior"
  techstack: string[];
  amount?: number;
  isVisible?: boolean;
  isPremium?: boolean;
  coverImage?: string; // admin manually pick pannina cover path (e.g. "/covers/22.png") — kudukalana random-ah pick aagum
  notifyUsers?: boolean;
}) {
  try {
    if (!role?.trim()) {
      return { success: false, error: "Role is required" };
    }

    const prompt = `Prepare questions for a job interview.
        ${companyName ? `The company is ${companyName}.` : ""}
        The job role is ${role}.
        The job experience level is ${level}.
        The tech stack used in the job is: ${techstack.join(", ")}.
        The focus between behavioural and technical questions should lean towards: ${type}.
        The amount of questions required is: ${amount}.

        CRITICAL: Provide a unique set of questions. Even if the role is common,
        ensure the questions are different from generic standard ones to test deeper knowledge.

        Please return only the questions, without any additional text.
        The questions may be read aloud by a voice assistant so do not use "/" or "*" or any other special characters which might break it.
        Return the questions formatted like this:
        ["Question 1", "Question 2", "Question 3"]`;

    const raw = await groqGenerateText(prompt, CREATE_INTERVIEW_SYSTEM_PROMPT);
    const questions = parseJsonFromModel<string[]>(raw);

    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("No questions returned from model");
    }

    const interview: Record<string, any> = {
      role: role.trim(),
      type,
      level,
      techstack,
      questions,
      finalized: true,
      coverImage: coverImage?.trim() ? coverImage.trim() : getRandomInterviewCover(),
      createdAt: new Date().toISOString(),
      isVisible,
      isPremium, // free-a irukuma illa premium-a nu decide pandra field (main app-la already use aaguthu)
    };

    if (companyName?.trim()) {
      interview.companyName = companyName.trim();
    }

    const ref = await db.collection("interviews").add(interview);

    if (notifyUsers && isVisible) {
      await notifyNewCompanyInterview({ role: interview.role, level, companyName });
    }

    return { success: true, interviewId: ref.id, interview: { id: ref.id, ...interview } };
  } catch (error) {
    console.error("Error creating company interview:", error);
    return { success: false, error: "Failed to create interview" };
  }
}

// Puthu company interview add panna ella users kudayum notify pandrom
// (broadcastNotification() reuse pannurom, mேலே already irukku).
async function notifyNewCompanyInterview({
  role,
  level,
  companyName,
}: {
  role: string;
  level?: string;
  companyName?: string;
}) {
  return broadcastNotification({
    title: "New Interview Added",
    message: `A new ${level ? level + " " : ""}${role}${
      companyName ? ` (${companyName})` : ""
    } interview is now available. Check it out and start practicing!`,
    type: "new_interview",
  });
}