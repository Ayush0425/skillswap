import Review from "../models/Review.js";
import Session from "../models/Session.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

// @desc    Create a review after a completed session
// @route   POST /api/reviews
// @access  Private
export const createReview = async (req, res, next) => {
  try {
    const { sessionId, rating, teachingQuality, communication, knowledge, comment } = req.body;

    const session = await Session.findById(sessionId);

    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    if (session.status !== "completed") {
      return res.status(400).json({ success: false, message: "Can only review completed sessions" });
    }

    // Only participants can review
    const isTeacher = session.teacher.toString() === req.user._id.toString();
    const isLearner = session.learner.toString() === req.user._id.toString();

    if (!isTeacher && !isLearner) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    // Determine who is being reviewed
    const reviewedUserId = isTeacher ? session.learner : session.teacher;

    // Check if already reviewed
    const existingReview = await Review.findOne({
      reviewer: req.user._id,
      session: sessionId,
    });

    if (existingReview) {
      return res.status(400).json({ success: false, message: "You have already reviewed this session" });
    }

    const review = await Review.create({
      reviewer: req.user._id,
      reviewedUser: reviewedUserId,
      session: sessionId,
      rating,
      teachingQuality,
      communication,
      knowledge,
      comment,
    });

    // Update user's average rating
    const reviewedUser = await User.findById(reviewedUserId);
    await reviewedUser.updateRating(rating);

    // Mark session as reviewed by this user
    if (isTeacher) {
      session.teacherReviewed = true;
    } else {
      session.learnerReviewed = true;
    }
    await session.save();

    // Notify reviewed user
    await Notification.create({
      recipient: reviewedUserId,
      type: "new_review",
      title: "New Review! ⭐",
      message: `${req.user.name} left you a ${rating}-star review`,
      link: `/profile`,
      relatedUser: req.user._id,
    });

    const populated = await Review.findById(review._id)
      .populate("reviewer", "name avatar")
      .populate("reviewedUser", "name avatar");

    res.status(201).json({ success: true, review: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for a user
// @route   GET /api/users/:id/reviews
// @access  Public
export const getUserReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ reviewedUser: req.params.id })
      .populate("reviewer", "name avatar")
      .populate("session", "date skill")
      .sort({ createdAt: -1 });

    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1);

    res.status(200).json({
      success: true,
      count: reviews.length,
      averageRating: Math.round(avg * 10) / 10,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};
