/**
 * Firestore query builders for date range filtering
 * Enables efficient backend pagination and filtering for dose logs
 */

const { db, COLLECTIONS } = require("../config/firebase");

/**
 * Build date range query for dose logs
 * Supports pagination with cursor-based queries
 */
const buildDoseLogQuery = (patientId, dateFrom = null, dateTo = null, limit = 50, cursor = null) => {
  let query = db.collection(COLLECTIONS.DOSE_LOGS).where("patientId", "==", patientId);

  // Add date range filtering if provided
  if (dateFrom) {
    const fromISO = `${dateFrom}T00:00:00.000Z`;
    query = query.where("loggedAt", ">=", fromISO);
  }

  if (dateTo) {
    const toISO = `${dateTo}T23:59:59.999Z`;
    query = query.where("loggedAt", "<=", toISO);
  }

  // Add ordering
  query = query.orderBy("loggedAt", "desc");

  // Add pagination
  if (cursor) {
    query = query.startAfter(cursor);
  }

  // Add limit
  query = query.limit(limit);

  return query;
};

/**
 * Get dose logs with date range using backend filtering
 * Returns logs + nextCursor for pagination
 */
const getDoseLogsWithDateRange = async (patientId, options = {}) => {
  const {
    dateFrom = null,
    dateTo = null,
    limit = 50,
    cursor = null,
  } = options;

  try {
    const query = buildDoseLogQuery(patientId, dateFrom, dateTo, limit + 1, cursor);
    const snapshot = await query.get();

    const docs = [];
    let nextCursor = null;

    snapshot.docs.forEach((doc, idx) => {
      if (idx < limit) {
        docs.push({ id: doc.id, ...doc.data() });
      } else {
        nextCursor = doc;
      }
    });

    return {
      logs: docs,
      nextCursor: nextCursor ? nextCursor.ref : null,
      hasMore: snapshot.docs.length > limit,
      count: docs.length,
    };
  } catch (error) {
    console.error("[getDoseLogsWithDateRange]", error);
    throw new Error(`Failed to fetch dose logs: ${error.message}`);
  }
};

/**
 * Get dose logs for date range without pagination (for analytics)
 */
const getDoseLogsForDateRange = async (patientId, dateFrom = null, dateTo = null) => {
  try {
    let query = db.collection(COLLECTIONS.DOSE_LOGS).where("patientId", "==", patientId);

    if (dateFrom) {
      const fromISO = `${dateFrom}T00:00:00.000Z`;
      query = query.where("loggedAt", ">=", fromISO);
    }

    if (dateTo) {
      const toISO = `${dateTo}T23:59:59.999Z`;
      query = query.where("loggedAt", "<=", toISO);
    }

    query = query.orderBy("loggedAt", "asc");

    const snapshot = await query.get();
    const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    return logs;
  } catch (error) {
    // Firestore error: If composite index is required, log hint
    if (error.message.includes("composite index")) {
      console.warn(
        `[getDoseLogsForDateRange] Composite index required. Set up in Firebase Console:` +
        ` Collection: ${COLLECTIONS.DOSE_LOGS}` +
        ` Fields: patientId (Ascending), loggedAt (Ascending)`
      );
    }
    console.error("[getDoseLogsForDateRange]", error);
    throw error;
  }
};

/**
 * Get dose logs by status and date range
 * Useful for filtering "missed" doses in a date range
 */
const getDoseLogsByStatus = async (patientId, status, dateFrom = null, dateTo = null) => {
  try {
    let query = db
      .collection(COLLECTIONS.DOSE_LOGS)
      .where("patientId", "==", patientId)
      .where("status", "==", status);

    if (dateFrom) {
      const fromISO = `${dateFrom}T00:00:00.000Z`;
      query = query.where("loggedAt", ">=", fromISO);
    }

    if (dateTo) {
      const toISO = `${dateTo}T23:59:59.999Z`;
      query = query.where("loggedAt", "<=", toISO);
    }

    query = query.orderBy("loggedAt", "desc");

    const snapshot = await query.get();
    const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    return logs;
  } catch (error) {
    console.error("[getDoseLogsByStatus]", error);
    throw error;
  }
};

/**
 * Get schedule adherence summary for a date range
 */
const getScheduleAdherenceSummary = async (patientId, dateFrom = null, dateTo = null) => {
  try {
    const logs = await getDoseLogsForDateRange(patientId, dateFrom, dateTo);

    const summary = {
      total: logs.length,
      taken: logs.filter(l => l.status === "taken").length,
      delayed: logs.filter(l => l.status === "delayed").length,
      missed: logs.filter(l => l.status === "missed").length,
      skipped: logs.filter(l => l.status === "skipped").length,
    };

    summary.adherenceRate = summary.total > 0
      ? ((summary.taken / summary.total) * 100).toFixed(1)
      : 0;

    return summary;
  } catch (error) {
    console.error("[getScheduleAdherenceSummary]", error);
    throw error;
  }
};

/**
 * FIRESTORE INDEX SETUP HINTS
 * 
 * To enable efficient date-range queries, set up these composite indexes in Firebase Console:
 * 
 * 1. For getDoseLogsWithDateRange:
 *    Collection: doseLogs
 *    Fields: patientId (Ascending), loggedAt (Descending)
 * 
 * 2. For getDoseLogsByStatus:
 *    Collection: doseLogs
 *    Fields: patientId (Ascending), status (Ascending), loggedAt (Descending)
 * 
 * 3. Optional (for better performance):
 *    Collection: doseLogs
 *    Fields: patientId (Ascending), loggedAt (Ascending), status (Ascending)
 */

module.exports = {
  buildDoseLogQuery,
  getDoseLogsWithDateRange,
  getDoseLogsForDateRange,
  getDoseLogsByStatus,
  getScheduleAdherenceSummary,
};
