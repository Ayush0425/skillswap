import Session from "../models/Session.js";
import SkillRequest from "../models/SkillRequest.js";
import User from "../models/User.js";
import CreditTransaction from "../models/CreditTransaction.js";
import Notification from "../models/Notification.js";

// @desc    Create a session from an accepted request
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

    // Only the requester or recipient can create the session
    const isParticipant =
      request.requester.toString() === req.user._id.toString() ||
      request.recipient.toString() === req.user._id.toString();

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const session = await Session.create({
      teacher: request.recipient,  // recipient teaches
      learner: request.requester,  // requester learns
      skill: request.skillWanted,
      request: requestId,
      date: new Date(date),
      startTime,
      endTime,
      meetingLink,
      notes,
    });

    // Update request status to reflect session scheduled
    request.status = "accepted";
    await request.save();

    const populated = await Session.findById(session._id)
      .populate("teacher", "name avatar rating")
      .populate("learner", "name avatar rating")
      .populate("skill", "name category");

    // Notify both parties
    const otherPartyId =
      request.requester.toString() === req.user._id.toString()
        ? request.recipient
        : request.requester;

    await Notification.create({
      recipient: otherPartyId,
      type: "session_reminder",
      title: "Session Scheduled",
      message: `A session has been scheduled for ${new Date(date).toLocaleDateString()}`,
      link: `/sessions/${session._id}`,
      relatedUser: req.user._id,
    });

    res.status(201).json({ success: true, session: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sessions for current user
// @route   GET /api/sessions
// @access  Private
export const getSessions = async (req, res, next) => {
  try {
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
      .populate("teacher", "name avatar rating bio")
      .populate("learner", "name avatar rating bio")
      .populate("skill", "name category description");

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

// @desc    Mark session as completed and transfer credits
// @route   PATCH /api/sessions/:id/complete
// @access  Private
export const completeSession = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id);

    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    const isParticipant =
      session.teacher.toString() === req.user._id.toString() ||
      session.learner.toString() === req.user._id.toString();

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    if (session.status === "completed") {
      return res.status(400).json({ success: false, message: "Session already completed" });
    }

    session.status = "completed";
    await session.save();

    // Transfer skill credits if not already done
    if (!session.creditsTransferred) {
      const learner = await User.findById(session.learner);
      const teacher = await User.findById(session.teacher);

      if (learner.skillCredits < 1) {
        return res.status(400).json({ success: false, message: "Learner has insufficient credits" });
      }

      // Deduct from learner
      learner.skillCredits -= 1;
      await learner.save({ validateBeforeSave: false });

      await CreditTransaction.create({
        user: learner._id,
        amount: -1,
        type: "spend",
        session: session._id,
        description: `Session completed: learned ${session.skill}`,
        balanceAfter: learner.skillCredits,
      });

      // Add to teacher
      teacher.skillCredits += 1;
      teacher.totalSessions += 1;
      await teacher.save({ validateBeforeSave: false });

      await CreditTransaction.create({
        user: teacher._id,
        amount: 1,
        type: "earn",
        session: session._id,
        description: `Session completed: taught skill`,
        balanceAfter: teacher.skillCredits,
      });

      session.creditsTransferred = true;
      await session.save();

      // Update learner session count too
      await User.findByIdAndUpdate(session.learner, { $inc: { totalSessions: 1 } });

      // Notify teacher
      await Notification.create({
        recipient: session.teacher,
        type: "credit_received",
        title: "+1 Skill Credit Earned! 💰",
        message: `You earned 1 credit for teaching`,
        link: `/sessions/${session._id}`,
        relatedUser: session.learner,
      });

      // Notify both to review
      await Notification.create({
        recipient: session.learner,
        type: "session_completed",
        title: "Session Completed",
        message: "Your session is complete! Please leave a review.",
        link: `/sessions/${session._id}`,
        relatedUser: session.teacher,
      });
    }

    res.status(200).json({ success: true, message: "Session marked as completed" });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a session
// @route   PATCH /api/sessions/:id/cancel
// @access  Private
export const cancelSession = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id);

    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    const isParticipant =
      session.teacher.toString() === req.user._id.toString() ||
      session.learner.toString() === req.user._id.toString();

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    if (session.status === "completed") {
      return res.status(400).json({ success: false, message: "Cannot cancel a completed session" });
    }

    session.status = "cancelled";
    await session.save();

    res.status(200).json({ success: true, message: "Session cancelled" });
  } catch (error) {
    next(error);
  }
};
