/**
 * Generates specific dose times based on frequency instructions
 * Frequency formats: OD (once daily), BD (twice daily), TID (thrice daily), 
 *                    QID (four times daily), SOS (as needed)
 */

const FREQUENCY_MAP = {
  OD: { times: [{ hour: 8, minute: 0, shift: "morning" }], label: "Once daily at 8 AM" },
  BD: { 
    times: [
      { hour: 8, minute: 0, shift: "morning" }, 
      { hour: 20, minute: 0, shift: "night" }
    ], 
    label: "Twice daily (8 AM, 8 PM)" 
  },
  TID: { 
    times: [
      { hour: 8, minute: 0, shift: "morning" }, 
      { hour: 14, minute: 0, shift: "evening" }, 
      { hour: 20, minute: 0, shift: "night" }
    ], 
    label: "Thrice daily (8 AM, 2 PM, 8 PM)" 
  },
  TDS: { 
    times: [
      { hour: 8, minute: 0, shift: "morning" }, 
      { hour: 14, minute: 0, shift: "evening" }, 
      { hour: 20, minute: 0, shift: "night" }
    ], 
    label: "Three times daily" 
  },
  QID: { 
    times: [
      { hour: 8, minute: 0, shift: "morning" }, 
      { hour: 12, minute: 0, shift: "morning" }, 
      { hour: 16, minute: 0, shift: "evening" }, 
      { hour: 20, minute: 0, shift: "night" }
    ], 
    label: "Four times daily" 
  },
  SOS: { times: [], label: "As needed (no scheduled times)" }, // SOS has no fixed times
};

/**
 * Generates dose schedules for a date range
 * @param {string} dateStarted - YYYY-MM-DD format
 * @param {string} dateEnded - YYYY-MM-DD format (optional)
 * @param {string} frequency - OD, BD, TID, QID, SOS
 * @returns {array} Array of objects with scheduledAt timestamps
 */
const generateDoseSchedules = (dateStarted, dateEnded, frequency, durationDays) => {
  const freq = FREQUENCY_MAP[frequency] || FREQUENCY_MAP.OD;
  
  if (freq.times.length === 0) {
    // SOS: No scheduled times, just return one entry
    return [{
      scheduledAt: new Date(dateStarted).toISOString(),
      frequency,
      isAsNeeded: true,
      shift: "morning", // Default shift for SOS
    }];
  }

  const schedules = [];
  const startDate = new Date(dateStarted);
  let endDate = dateEnded ? new Date(dateEnded) : null;

  // If no explicit end date, use durationDays or fallback to 7 days
  if (!endDate) {
    const days = durationDays ? parseInt(durationDays) : 7;
    endDate = new Date(startDate.getTime() + (days - 1) * 24 * 60 * 60 * 1000);
  }
  
  const lastDate = endDate;
  
  let currentDate = new Date(startDate);
  while (currentDate <= lastDate) {
    // For each scheduled time in this frequency
    for (const timeSpec of freq.times) {
      const scheduleTime = new Date(currentDate);
      scheduleTime.setHours(timeSpec.hour, timeSpec.minute, 0, 0);
      
      schedules.push({
        scheduledAt: scheduleTime.toISOString(),
        frequency,
        shift: timeSpec.shift,
      });
    }
    
    // Move to next day
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return schedules;
};

/**
 * Parses frequency instruction and generates single array of dose times per day
 * Used for UI display of "doses per day" pattern
 */
const getFrequencyInfo = (frequency) => {
  return FREQUENCY_MAP[frequency] || FREQUENCY_MAP.OD;
};

module.exports = {
  generateDoseSchedules,
  getFrequencyInfo,
  FREQUENCY_MAP,
};
