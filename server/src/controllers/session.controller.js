import mongoose from "mongoose";
import Session, { activeSessionStatuses as activeStatuses, unresolvedSessionStatuses } from "../models/Session.js";
import SkillRequest from "../models/SkillRequest.js";
import User from "../models/User.js";
import CreditTransaction from "../models/CreditTransaction.js";
import Notification from "../models/Notification.js";
import {
  timeToMinutes,
  doIntervalsOverlap,
  getDayOfWeek,
  getDayBoundaries,
} from "../utils/time.js";
import { runInTransaction } from "../utils/transaction.js";
import { generateMeetingLink } from "../utils/meeting.js";

const sessionError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

async function getParticipantSession(id, userId, dbSession) {
  const session = await Session.findById(id).session(dbSession);
  if (!session) throw sessionError(404, "Session not found");
  if (!session.teacher.equals(userId) && !session.learner.equals(userId)) {
    throw sessionError(403, "Not authorized");
  }
  return session;
}

async function settleSessionCredit(session, dbSession) {
  const learner = await User.findOneAndUpdate(
    { _id: session.learner, lockedCredits: { $gte: 1 } },
    { $inc: { lockedCredits: -1, totalSessions: 1 } },
    { new: true, session: dbSession }
  );
  const teacher = await User.findByIdAndUpdate(
    session.teacher,
    { $inc: { skillCredits: 1, totalSessions: 1 } },
    { new: true, session: dbSession }
  );
  if (!learner || !teacher) throw sessionError(409, "Session credit could not be settled");

  // The learner's spend was already recorded when the credit moved to escrow.
  await new CreditTransaction({
    user: session.teacher,
    amount: 1,
    type: "earn",
    session: session._id,
    description: "Session completed: taught skill (+1 credit)",
    balanceAfter: teacher.skillCredits,
  }).save({ session: dbSession });

  session.creditLocked = false;
  session.creditsTransferred = true;
  session.status = "completed";
  session.completedAt = new Date();
  session.autoReleaseAt = null;
  await session.save({ session: dbSession });
}

/**
 * Background auto-release processor. Settles sessions where teacher confirmed
 * and 24-hour learner dispute window has expired without dispute.
 */
export const processAutoReleaseSessions = async () => {
  try {
    const expiredSessions = await Session.find({
      status: { $in: ["scheduled", "in_progress"] },
      teacherConfirmed: true,
      learnerConfirmed: false,
      isDisputed: false,
      autoReleaseAt: { $lte: new Date() },
    });

    for (const s of expiredSessions) {
      try {
        await runInTransaction(async (dbSession) => {
          const current = await Session.findOne({
            _id: s._id,
            status: { $in: activeStatuses },
            teacherConfirmed: true,
            learnerConfirmed: false,
            isDisputed: false,
            creditLocked: true,
            creditsTransferred: false,
            autoReleaseAt: { $lte: new Date() },
          }).session(dbSession);
          if (!current) return;

          await settleSessionCredit(current, dbSession);
          await new Notification({
            recipient: current.teacher,
            type: "credit_received",
            title: "Credit Auto-Released",
            message: "Session credit was automatically released to your account after 24 hours.",
            link: "/sessions",
            relatedUser: current.learner,
          }).save({ session: dbSession });
        });
      } catch (err) {
        console.error(`Error auto-releasing session ${s._id}:`, err.message);
      }
    }
  } catch (err) {
    console.error("Error processing auto-release sessions:", err.message);
  }
};

// @desc    Create a session from an accepted request with Escrow Locking & Minute Calendar Overlap Math
// @route   POST /api/sessions
// @access  Private
export const createSession = async (req, res, next) => {
  try {
    const { requestId, date, startTime, endTime, meetingLink, notes } = req.body;

    const request = await SkillRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    if (request.status !== "accepted") {
      return res.status(400).json({ success: false, message: "Request must be accepted first" });
    }

    const isParticipant =
      request.requester.toString() === req.user._id.toString() ||
      request.recipient.toString() === req.user._id.toString();

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    // 1. Minute-from-midnight validation
    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);

    if (startMinutes === null || endMinutes === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid time format. Please provide HH:MM in 24-hour format (e.g. 14:30).",
      });
    }

    if (endMinutes - startMinutes !== 30) {
      return res.status(400).json({ success: false, message: "New sessions are 30 minutes and cost 1 Skill Credit." });
    }

    const sessionDate = new Date(date);
    if (isNaN(sessionDate.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid date provided." });
    }

    const teacherUser = await User.findById(request.recipient);
    const learnerUser = await User.findById(request.requester);

    if (!teacherUser || !learnerUser) {
      return res.status(404).json({ success: false, message: "Participants not found." });
    }

    // 2. Validate teacher's recurring availability on that weekday
    const dayOfWeek = getDayOfWeek(sessionDate);
    if (teacherUser.availability && teacherUser.availability.length > 0) {
      const daySlots = teacherUser.availability.filter((a) => a.day === dayOfWeek);
      if (daySlots.length > 0) {
        const fitsAnySlot = daySlots.some((slot) => {
          const slotStart = timeToMinutes(slot.start);
          const slotEnd = timeToMinutes(slot.end);
          return (
            slotStart !== null &&
            slotEnd !== null &&
            slotStart <= startMinutes &&
            endMinutes <= slotEnd
          );
        });

        if (!fitsAnySlot) {
          const hoursList = daySlots.map((s) => `${s.start}-${s.end}`).join(", ");
          return res.status(400).json({
            success: false,
            message: `Teacher is only available on ${dayOfWeek} during: ${hoursList}.`,
          });
        }
      }
    }

    const customLink = typeof meetingLink === "string" ? meetingLink.trim() : "";
    if (customLink) {
      try {
        if (new URL(customLink).protocol !== "https:") throw new Error();
      } catch {
        throw sessionError(400, "Use an HTTPS URL for the meeting link.");
      }
    }

    const sessionId = new mongoose.Types.ObjectId();
    const generatedMeeting = generateMeetingLink(sessionId);
    const { startOfDay, endOfDay } = getDayBoundaries(sessionDate);

    const session = await runInTransaction(async (dbSession) => {
      // Writing both participant records serializes bookings that share either participant.
      await User.updateMany(
        { _id: { $in: [learnerUser._id, teacherUser._id] } },
        { $inc: { bookingRevision: 1 } },
        { session: dbSession }
      );
      const participants = [teacherUser._id, learnerUser._id];
      const existing = await Session.find({
        $or: [{ teacher: { $in: participants } }, { learner: { $in: participants } }],
        date: { $gte: startOfDay, $lte: endOfDay },
        status: { $in: activeStatuses },
      }).session(dbSession);

      for (const booked of existing) {
        const bookedStart = booked.startMinutes ?? timeToMinutes(booked.startTime);
        const bookedEnd = booked.endMinutes ?? timeToMinutes(booked.endTime);
        if (doIntervalsOverlap(startMinutes, endMinutes, bookedStart, bookedEnd)) {
          throw sessionError(409, `A participant already has a session from ${booked.startTime} to ${booked.endTime} on this date.`);
        }
      }

      const unresolvedSession = await Session.exists({
        request: requestId,
        status: { $in: unresolvedSessionStatuses },
      }).session(dbSession);
      if (unresolvedSession) {
        throw sessionError(409, "Finish or resolve the existing session before booking another for this exchange.");
      }

      const lockedLearner = await User.findOneAndUpdate(
        { _id: learnerUser._id, skillCredits: { $gte: 1 } },
        { $inc: { skillCredits: -1, lockedCredits: 1 } },
        { new: true, session: dbSession }
      );
      if (!lockedLearner) throw sessionError(400, "Learner needs 1 available Skill Credit to book.");

      await new Session({
        _id: sessionId,
        teacher: teacherUser._id,
        learner: learnerUser._id,
        skill: request.skillWanted,
        request: requestId,
        date: sessionDate,
        startTime,
        endTime,
        startMinutes,
        endMinutes,
        meetingLink: customLink || generatedMeeting.meetingLink,
        roomName: generatedMeeting.roomName,
        notes: notes || "",
        creditLocked: true,
      }).save({ session: dbSession });

      await new CreditTransaction({
        user: learnerUser._id,
        amount: -1,
        type: "escrow_lock",
        session: sessionId,
        description: "1 credit held in escrow for the booked session",
        balanceAfter: lockedLearner.skillCredits,
      }).save({ session: dbSession });

      await new Notification({
        recipient: learnerUser._id.equals(req.user._id) ? teacherUser._id : learnerUser._id,
        type: "session_reminder",
        title: "Session Scheduled",
        message: `A session has been scheduled for ${sessionDate.toISOString().slice(0, 10)} at ${startTime}`,
        link: "/sessions",
        relatedUser: req.user._id,
      }).save({ session: dbSession });

      return Session.findById(sessionId)
        .session(dbSession)
        .populate([
          { path: "teacher", select: "name avatar rating", ordered: true },
          { path: "learner", select: "name avatar rating" },
          { path: "skill", select: "name category" },
        ]);
    });

    res.status(201).json({ success: true, session });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sessions for current user (with auto-release trigger)
// @route   GET /api/sessions
// @access  Private
export const getSessions = async (req, res, next) => {
  try {
    // Run background check for any sessions due for 24h auto-release
    processAutoReleaseSessions().catch(() => {});

    const { status, role } = req.query;

    let query = {
      $or: [{ teacher: req.user._id }, { learner: req.user._id }],
    };

    if (status) query.status = status;
    if (role === "teacher") {
      query = { teacher: req.user._id };
      if (status) query.status = status;
    } else if (role === "learner") {
      query = { learner: req.user._id };
      if (status) query.status = status;
    }

    const sessions = await Session.find(query)
      .populate("teacher", "name avatar rating")
      .populate("learner", "name avatar rating")
      .populate("skill", "name category")
      .populate("disputedBy", "name")
      .sort({ date: -1 });

    res.status(200).json({ success: true, count: sessions.length, sessions });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single session
// @route   GET /api/sessions/:id
// @access  Private
export const getSessionById = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate("teacher", "name avatar rating bio availability")
      .populate("learner", "name avatar rating bio")
      .populate("skill", "name category description")
      .populate("disputedBy", "name");

    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    const isParticipant =
      session.teacher._id.toString() === req.user._id.toString() ||
      session.learner._id.toString() === req.user._id.toString();

    if (!isParticipant && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    res.status(200).json({ success: true, session });
  } catch (error) {
    next(error);
  }
};

// @desc    Dual Confirmation: Confirm session completion & trigger settlement or 24h timer
// @route   PATCH /api/sessions/:id/confirm
// @access  Private
export const confirmSession = async (req, res, next) => {
  try {
    const result = await runInTransaction(async (dbSession) => {
      const session = await getParticipantSession(req.params.id, req.user._id, dbSession);
      if (session.status === "completed") {
        return { message: "Session already completed", session };
      }
      if (!activeStatuses.includes(session.status) || session.isDisputed) {
        throw sessionError(400, `Cannot confirm session with status '${session.status}'`);
      }

      const now = new Date();
      if (session.learner.equals(req.user._id)) {
        if (!session.creditLocked || session.creditsTransferred) {
          throw sessionError(409, "This session has no credit held in escrow");
        }
        session.learnerConfirmed = true;
        session.learnerConfirmedAt = now;
        await settleSessionCredit(session, dbSession);

        await new Notification({
          recipient: session.teacher,
          type: "credit_received",
          title: "+1 Skill Credit Earned",
          message: `${req.user.name} confirmed the session. 1 credit was added to your balance.`,
          link: "/sessions",
          relatedUser: session.learner,
        }).save({ session: dbSession });

        return { message: "Session confirmed by learner. Credit released to teacher.", session };
      }

      if (session.teacherConfirmed) return { message: "Session already confirmed by teacher", session };

      session.teacherConfirmed = true;
      session.teacherConfirmedAt = now;
      session.autoReleaseAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      await session.save({ session: dbSession });

      await new Notification({
        recipient: session.learner,
        type: "session_completed",
        title: "Teacher Marked Session Completed",
        message: `${req.user.name} marked the session as completed. Please confirm or dispute within 24 hours.`,
        link: "/sessions",
        relatedUser: session.teacher,
      }).save({ session: dbSession });

      return { message: "Session marked completed by teacher. Credit auto-releases after 24 hours unless disputed.", session };
    });

    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

// @desc    Dispute a session (freezes auto-release & locks escrow pending review)
// @route   PATCH /api/sessions/:id/dispute
// @access  Private
export const disputeSession = async (req, res, next) => {
  try {
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    const session = await runInTransaction(async (dbSession) => {
      const current = await getParticipantSession(req.params.id, req.user._id, dbSession);
      if (current.status === "disputed") return current;
      if (!activeStatuses.includes(current.status)) {
        throw sessionError(400, `Cannot dispute session with status '${current.status}'`);
      }

      current.isDisputed = true;
      current.status = "disputed";
      current.disputeReason = reason || "Session dispute raised";
      current.disputedBy = req.user._id;
      current.disputedAt = new Date();
      current.autoReleaseAt = null;
      await current.save({ session: dbSession });

      await new Notification({
        recipient: current.teacher.equals(req.user._id) ? current.learner : current.teacher,
        type: "session_reminder",
        title: "Session Disputed",
        message: `${req.user.name} reported an issue with this session: "${reason || "No details provided"}"`,
        link: "/sessions",
        relatedUser: req.user._id,
      }).save({ session: dbSession });

      return current;
    });

    res.status(200).json({
      success: true,
      message: "Session marked as disputed. Escrow funds remain locked.",
      session,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Backward-compatible complete endpoint (routes directly to confirmSession)
// @route   PATCH /api/sessions/:id/complete
// @access  Private
export const completeSession = async (req, res, next) => {
  return confirmSession(req, res, next);
};

// @desc    Cancel a session with escrow release refund
// @route   PATCH /api/sessions/:id/cancel
// @access  Private
export const cancelSession = async (req, res, next) => {
  try {
    const message = await runInTransaction(async (dbSession) => {
      const session = await getParticipantSession(req.params.id, req.user._id, dbSession);
      if (session.status === "cancelled") return "Session already cancelled";
      if (session.status === "completed") throw sessionError(400, "Cannot cancel a completed session");

      if (session.creditLocked && !session.creditsTransferred) {
        const learner = await User.findOneAndUpdate(
          { _id: session.learner, lockedCredits: { $gte: 1 } },
          { $inc: { lockedCredits: -1, skillCredits: 1 } },
          { new: true, session: dbSession }
        );
        if (!learner) throw sessionError(409, "Session credit could not be refunded");

        await new CreditTransaction({
          user: session.learner,
          amount: 1,
          type: "escrow_release",
          session: session._id,
          description: "Escrow released: session cancelled",
          balanceAfter: learner.skillCredits,
        }).save({ session: dbSession });

        session.creditLocked = false;
      }

      session.status = "cancelled";
      session.isDisputed = false;
      session.autoReleaseAt = null;
      await session.save({ session: dbSession });

      await new Notification({
        recipient: session.teacher.equals(req.user._id) ? session.learner : session.teacher,
        type: "session_reminder",
        title: "Session Cancelled",
        message: `${req.user.name} cancelled the scheduled session.`,
        link: "/sessions",
        relatedUser: req.user._id,
      }).save({ session: dbSession });

      return "Session cancelled and escrow released.";
    });

    res.status(200).json({ success: true, message });
  } catch (error) {
    next(error);
  }
};
