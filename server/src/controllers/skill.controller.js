import Skill from "../models/Skill.js";

// @desc    Get all skills
// @route   GET /api/skills
// @access  Public
export const getSkills = async (req, res, next) => {
  try {
    const { category, search, page = 1, limit = 50 } = req.query;

    const query = {};

    if (category) query.category = category;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;
    const total = await Skill.countDocuments(query);

    const skills = await Skill.find(query)
      .sort({ usageCount: -1, name: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      count: skills.length,
      total,
      skills,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single skill
// @route   GET /api/skills/:id
// @access  Public
export const getSkillById = async (req, res, next) => {
  try {
    const skill = await Skill.findById(req.params.id);

    if (!skill) {
      return res.status(404).json({ success: false, message: "Skill not found" });
    }

    res.status(200).json({ success: true, skill });
  } catch (error) {
    next(error);
  }
};

// @desc    Create skill (admin only in production, open for development)
// @route   POST /api/skills
// @access  Private/Admin
export const createSkill = async (req, res, next) => {
  try {
    const { name, category, description } = req.body;

    const existing = await Skill.findOne({ name: { $regex: `^${name}$`, $options: "i" } });
    if (existing) {
      return res.status(400).json({ success: false, message: "Skill already exists" });
    }

    const skill = await Skill.create({ name, category, description });

    res.status(201).json({ success: true, skill });
  } catch (error) {
    next(error);
  }
};

// @desc    Update skill
// @route   PATCH /api/skills/:id
// @access  Private/Admin
export const updateSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!skill) {
      return res.status(404).json({ success: false, message: "Skill not found" });
    }

    res.status(200).json({ success: true, skill });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete skill
// @route   DELETE /api/skills/:id
// @access  Private/Admin
export const deleteSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findByIdAndDelete(req.params.id);

    if (!skill) {
      return res.status(404).json({ success: false, message: "Skill not found" });
    }

    res.status(200).json({ success: true, message: "Skill deleted" });
  } catch (error) {
    next(error);
  }
};

// @desc    Get skill categories
// @route   GET /api/skills/categories
// @access  Public
export const getCategories = async (req, res, next) => {
  try {
    const categories = [
      "Programming", "Design", "Marketing", "Languages",
      "Music", "Fitness", "Photography", "Business", "Academic", "Other",
    ];

    const counts = await Skill.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const result = categories.map((cat) => {
      const found = counts.find((c) => c._id === cat);
      return { category: cat, count: found ? found.count : 0 };
    });

    res.status(200).json({ success: true, categories: result });
  } catch (error) {
    next(error);
  }
};
