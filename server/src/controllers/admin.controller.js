import User from "../models/User.js";
import Report from "../models/Report.js";
import Skill from "../models/Skill.js";
import Session from "../models/Session.js";
import Review from "../models/Review.js";
import Notification from "../models/Notification.js";

// @desc    Admin - get dashboard stats
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalSessions,
      completedSessions,
      pendingReports,
      totalSkills,
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "user", isActive: true }),
      Session.countDocuments(),
      Session.countDocuments({ status: "completed" }),
      Report.countDocuments({ status: "pending" }),
      Skill.countDocuments(),
    ]);

    // User growth - last 7 days
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const newUsersThisWeek = await User.countDocuments({ createdAt: { $gte: sevenDaysAgo } });

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        totalSessions,
        completedSessions,
        pendingReports,
        totalSkills,
        newUsersThisWeek,
        completionRate: totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin - get all users
// @route   GET /api/admin/users
// @access  Private/Admin
export const adminGetUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role, status } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }
    if (role) query.role = role;
    if (status === "banned") query.isBanned = true;
    if (status === "active") query.isActive = true;

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({ success: true, total, users });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin - ban/unban user
// @route   PATCH /api/admin/users/:id/ban
// @access  Private/Admin
export const banUser = async (req, res, next) => {
  try {
    const { ban } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBanned: ban },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Notify user
    if (ban) {
      await Notification.create({
        recipient: user._id,
        type: "system",
        title: "Account Suspended",
        message: "Your account has been suspended by an administrator",
        link: "",
      });
    }

    res.status(200).json({
      success: true,
      message: ban ? "User banned" : "User unbanned",
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin - get reports
// @route   GET /api/admin/reports
// @access  Private/Admin
export const getReports = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (status) query.status = status;

    const total = await Report.countDocuments(query);
    const reports = await Report.find(query)
      .populate("reporter", "name email avatar")
      .populate("reportedUser", "name email avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({ success: true, total, reports });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin - update report status
// @route   PATCH /api/admin/reports/:id
// @access  Private/Admin
export const updateReport = async (req, res, next) => {
  try {
    const { status, adminNote } = req.body;

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status, adminNote, resolvedBy: req.user._id },
      { new: true }
    )
      .populate("reporter", "name")
      .populate("reportedUser", "name");

    if (!report) {
      return res.status(404).json({ success: false, message: "Report not found" });
    }

    res.status(200).json({ success: true, report });
  } catch (error) {
    next(error);
  }
};
