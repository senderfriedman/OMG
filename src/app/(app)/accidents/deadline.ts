/** EYFS: notify Ofsted as soon as reasonably practicable, and within 14 days at the latest. */
export const ofstedDeadline = (occurredAt: Date) => new Date(occurredAt.getTime() + 14 * 24 * 60 * 60 * 1000);
