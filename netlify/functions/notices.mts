import { addDays, londonMidnight } from "../../src/shared/dates";
import { badRequest, dateParam, guarded } from "./_shared/http";
import { calendarDb } from "./_shared/mongo";
import { type EventDoc, selectNotices } from "./_shared/notices";

export default guarded(async (url) => {
  const date = dateParam(url);
  if (!date) return badRequest("date=YYYY-MM-DD required");
  // The week after the service: Monday through the following Sunday.
  const start = londonMidnight(addDays(date, 1));
  const end = londonMidnight(addDays(date, 8));

  const events = await (await calendarDb())
    .collection<EventDoc>("events")
    .find({
      visibility: { $ne: "private" },
      $or: [
        { date: { $gte: start, $lt: end } },
        {
          recursWeekly: true,
          date: { $lt: start },
          $or: [
            { "recursionDetails.endDate": { $exists: false } },
            { "recursionDetails.endDate": null },
            { "recursionDetails.endDate": { $gte: start } },
          ],
        },
      ],
    })
    .toArray();

  return Response.json(selectNotices(events, date));
});
