import SkillRequest from "../models/SkillRequest.js";
import Notification from "../models/Notification.js";
import Session, { unresolvedSessionStatuses } from "../models/Session.js";

const sessionPriority = ["disputed", "in_progress", "scheduled", "completed"];

// @desc    Send a skill exchange request
// @route   POST /api/requests
// @access  Private
export const sendRequest = async (req, res, next) => {
  try {
    const { recipientId, skillOffered, skillWanted, message, preferredTime } = req.body;

    // Can't request yourself
    if (recipientId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "You can't send a request to yourself" });
    }

    // Check for existing pending request between these users
    const existing = await SkillRequest.findOne({
      requester: req.user._id,
      recipient: recipientId,
      status: "pending",
    });

    if (existing) {
      return res.status(400).json({ success: false, message: "You already have a pending request with this user" });
    }

    const request = await SkillRequest.create({
      requester: req.user._id,
      recipient: recipientId,
      skillOffered,
      skillWanted,
      message,
      preferredTime,
    });

    // Create notification for recipient
    await Notification.create({
      recipient: recipientId,
      type: "new_request",
      title: "New Skill Exchange Request",
      message: `${req.user.name} wants to exchange skills with you!`,
      link: `/requests`,
      relatedUser: req.user._id,
    });

    const populated = await SkillRequest.findById(request._id)
      .populate("requester", "name avatar rating")
      .populate("recipient", "name avatar rating")
      .populate("skillOffered", "name category")
      .populate("skillWanted", "name category");

    res.status(201).json({ success: true, request: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Get my requests (sent and received)
// @route   GET /api/requests
// @access  Private
export const getRequests = async (req, res, next) => {
  try {
    const { type = "all", status } = req.query;

    let query = {};

    if (type === "sent") {
      query.requester = req.user._id;
    } else if (type === "received") {
      query.recipient = req.user._id;
    } else {
      query.$or = [{ requester: req.user._id }, { recipient: req.user._id }];
    }

    if (status) query.status = status;

    const requests = await SkillRequest.find(query)
      .populate("requester", "name avatar rating")
      .populate("recipient", "name avatar rating")
      .populate("skillOffered", "name category")
      .populate("skillWanted", "name category")
      .sort({ createdAt: -1 })
      .lean();

    const acceptedIds = requests.filter((request) => request.status === "accepted").map((request) => request._id);
    const sessionStates = acceptedIds.length ? await Session.aggregate([
      {
        $match: {
          request: { $in: acceptedIds },
          $or: [{ learner: req.user._id }, { teacher: req.user._id }],
          status: { $in: [...unresolvedSessionStatuses, "completed"] },
        },
      },
      { $group: { _id: "$request", statuses: { $addToSet: "$status" } } },
    ]) : [];
    const statesByRequest = new Map(sessionStates.map(({ _id, statuses }) => [
      _id.toString(),
      sessionPriority.find((state) => statuses.includes(state)),
    ]));
    const requestsWithSessionStatus = requests.map((request) => ({
      ...request,
      sessionStatus: statesByRequest.get(request._id.toString()) ?? null,
    }));

    res.status(200).json({ success: true, count: requests.length, requests: requestsWithSessionStatus });
  } catch (error) {
    next(error);
  }
};

// @desc    Accept a request
// @route   PATCH /api/requests/:id/accept
// @access  Private
export const acceptRequest = async (req, res, next) => {
  try {
    const request = await SkillRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    if (request.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    if (request.status !== "pending") {
      return res.status(400).json({ success: false, message: "Request is no longer pending" });
    }

    request.status = "accepted";
    await request.save();

    // Notify the requester
    await Notification.create({
      recipient: request.requester,
      type: "request_accepted",
      title: "Request Accepted! 🎉",
      message: `${req.user.name} accepted your skill exchange request`,
      link: `/sessions`,
      relatedUser: req.user._id,
    });

    const populated = await SkillRequest.findById(request._id)
      .populate("requester", "name avatar rating")
      .populate("recipient", "name avatar rating")
      .populate("skillOffered", "name category")
      .populate("skillWanted", "name category");

    res.status(200).json({ success: true, request: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject a request
// @route   PATCH /api/requests/:id/reject
// @access  Private
export const rejectRequest = async (req, res, next) => {
  try {
    const request = await SkillRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    if (request.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    if (request.status !== "pending") {
      return res.status(400).json({ success: false, message: "Request is no longer pending" });
    }

    request.status = "rejected";
    await request.save();

    // Notify requester
    await Notification.create({
      recipient: request.requester,
      type: "request_rejected",
      title: "Request Update",
      message: `${req.user.name} declined your skill exchange request`,
      link: `/requests`,
      relatedUser: req.user._id,
    });

    res.status(200).json({ success: true, message: "Request rejected" });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a request
// @route   DELETE /api/requests/:id
// @access  Private
export const cancelRequest = async (req, res, next) => {
  try {
    const request = await SkillRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }

    if (request.requester.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    if (request.status === "accepted") {
      return res.status(400).json({ success: false, message: "Cannot cancel an accepted request. Cancel the session instead." });
    }

    request.status = "cancelled";
    await request.save();

    res.status(200).json({ success: true, message: "Request cancelled" });
  } catch (error) {
    next(error);
  }
};
