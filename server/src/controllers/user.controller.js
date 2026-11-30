import CreditTransaction from "../models/CreditTransaction.js";
import User from "../models/User.js";

// @desc    Get all users (with search/filter)
// @route   GET /api/users
// @access  Public
export const getUsers = async (req, res, next) => {
  try {
    const {
      skill,
      category,
      experience,
      rating,
      language,
      location,
      page = 1,
      limit = 12,
      search,
    } = req.query;

    const query = { isActive: true, isBanned: false };
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 12));
    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);

    // Text search by name
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { bio: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
      ];
    }

    if (experience) query.experienceLevel = experience;
    if (language) query.languages = { $in: [language] };
    if (location) query.location = { $regex: location, $options: "i" };
    if (rating) query.rating = { $gte: parseFloat(rating) };

    // Skill filter (by skill id or name via populate)
    let skillFilter = {};
    if (skill) {
      const { default: Skill } = await import("../models/Skill.js");
      const skillDocs = await Skill.find({ name: { $regex: skill, $options: "i" } });
      const skillIds = skillDocs.map((s) => s._id);
      skillFilter = { $or: [{ skillsToTeach: { $in: skillIds } }, { skillsToLearn: { $in: skillIds } }] };
      query.$and = [skillFilter];
    }

    const skip = (pageNumber - 1) * pageSize;
    const total = await User.countDocuments(query);

    const users = await User.find(query)
      .select("-email -password -resetPasswordToken -resetPasswordExpire")
      .populate("skillsToTeach", "name category")
      .populate("skillsToLearn", "name category")
      .sort({ rating: -1, totalSessions: -1 })
      .skip(skip)
      .limit(pageSize);

    res.status(200).json({
      success: true,
      count: users.length,
      total,
      pages: Math.ceil(total / pageSize),
      currentPage: pageNumber,
      users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Public
export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-email -password -resetPasswordToken -resetPasswordExpire")
      .populate("skillsToTeach", "name category description")
      .populate("skillsToLearn", "name category description");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.isBanned) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile
// @route   PATCH /api/users/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ["name", "bio", "location", "experienceLevel", "languages", "availability", "avatar"];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    })
      .select("-password")
      .populate("skillsToTeach", "name category")
      .populate("skillsToLearn", "name category");

    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update skills
// @route   PATCH /api/users/skills
// @access  Private
export const updateSkills = async (req, res, next) => {
  try {
    const { skillsToTeach, skillsToLearn } = req.body;

    const updates = {};
    if (skillsToTeach !== undefined) updates.skillsToTeach = skillsToTeach;
    if (skillsToLearn !== undefined) updates.skillsToLearn = skillsToLearn;

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    })
      .select("-password")
      .populate("skillsToTeach", "name category")
      .populate("skillsToLearn", "name category");

    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password
// @route   PATCH /api/users/password
// @access  Private
export const getCreditHistory = async (req, res, next) => {
  try {
    const transactions = await CreditTransaction.find({ user: req.user._id })
      .select("amount type description balanceAfter createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .limit(30);
    res.json({ success: true, transactions });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== "string" || typeof newPassword !== "string" ||
        newPassword.length < 12 || Buffer.byteLength(newPassword, "utf8") > 72) {
      return res.status(400).json({
        success: false,
        message: "Enter your current password and a new password of at least 12 characters and at most 72 bytes.",
      });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ success: false, message: "Choose a different new password." });
    }

    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    next(error);
  }
};
