import { db } from "./firebase-admin";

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
    const [usersSnap, interviewsSnap, feedbackSnap] = await Promise.all([
      db.collection("users").count().get(),
      db.collection("interviews").count().get(),
      db.collection("feedback").count().get(),
    ]);

    return {
      success: true,
      totalUsers: usersSnap.data().count,
      totalInterviews: interviewsSnap.data().count,
      totalFeedback: feedbackSnap.data().count,
    };
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return { success: false, totalUsers: 0, totalInterviews: 0, totalFeedback: 0 };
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
