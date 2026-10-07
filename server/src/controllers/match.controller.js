import User from "../models/User.js";

// Matching algorithm weights
const WEIGHTS = {
  skillMatch: 0.40,
  learningMatch: 0.30,
  availability: 0.15,
  rating: 0.10,
  language: 0.05,
};

const calculateMatchScore = (currentUser, candidate) => {
  let score = 0;

  // 1. Skill Match — what I teach matches what they want to learn
  const myTeachIds = currentUser.skillsToTeach.map((s) => s._id?.toString() || s.toString());
  const theirLearnIds = candidate.skillsToLearn.map((s) => s._id?.toString() || s.toString());
  const teachMatchCount = myTeachIds.filter((id) => theirLearnIds.includes(id)).length;
  const teachMatchRatio = theirLearnIds.length > 0 ? teachMatchCount / theirLearnIds.length : 0;
  score += teachMatchRatio * WEIGHTS.skillMatch * 100;

  // 2. Learning Match — what I want to learn matches what they teach
  const myLearnIds = currentUser.skillsToLearn.map((s) => s._id?.toString() || s.toString());
  const theirTeachIds = candidate.skillsToTeach.map((s) => s._id?.toString() || s.toString());
  const learnMatchCount = myLearnIds.filter((id) => theirTeachIds.includes(id)).length;
  const learnMatchRatio = myLearnIds.length > 0 ? learnMatchCount / myLearnIds.length : 0;
  score += learnMatchRatio * WEIGHTS.learningMatch * 100;

  // 3. Availability overlap
  const myDays = currentUser.availability.map((a) => a.day);
  const theirDays = candidate.availability.map((a) => a.day);
  const overlapDays = myDays.filter((d) => theirDays.includes(d)).length;
  const availabilityScore = myDays.length > 0 ? overlapDays / myDays.length : 0;
  score += availabilityScore * WEIGHTS.availability * 100;

  // 4. Rating (normalize 0-5 to 0-1)
  score += (candidate.rating / 5) * WEIGHTS.rating * 100;

  // 5. Language overlap
  const myLangs = currentUser.languages || [];
  const theirLangs = candidate.languages || [];
  const langOverlap = myLangs.filter((l) => theirLangs.includes(l)).length;
  const langScore = myLangs.length > 0 ? langOverlap / myLangs.length : 0.5;
  score += langScore * WEIGHTS.language * 100;

  return Math.round(Math.min(score, 100));
};

// @desc    Get matches for current user
// @route   GET /api/matches
// @access  Private
export const getMatches = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user._id)
      .populate("skillsToTeach")
      .populate("skillsToLearn");

    if (!currentUser.skillsToTeach.length && !currentUser.skillsToLearn.length) {
      return res.status(200).json({
        success: true,
        message: "Add skills to teach and learn to find matches",
        matches: [],
      });
    }

    // Get potential candidates
    const myTeachIds = currentUser.skillsToTeach.map((s) => s._id);
    const myLearnIds = currentUser.skillsToLearn.map((s) => s._id);

    const candidates = await User.find({
      _id: { $ne: req.user._id },
      isActive: true,
      isBanned: false,
      $or: [
        { skillsToLearn: { $in: myTeachIds } }, // They want what I teach
        { skillsToTeach: { $in: myLearnIds } },  // They teach what I want
      ],
    })
      .populate("skillsToTeach", "name category")
      .populate("skillsToLearn", "name category")
      .select("-password")
      .limit(50);

    // Calculate match scores
    const matches = candidates
      .map((candidate) => ({
        user: candidate,
        matchScore: calculateMatchScore(currentUser, candidate),
        teachMatches: currentUser.skillsToTeach
          .filter((s) =>
            candidate.skillsToLearn.some((sl) => sl._id.toString() === s._id.toString())
          )
          .map((s) => s.name),
        learnMatches: currentUser.skillsToLearn
          .filter((s) =>
            candidate.skillsToTeach.some((st) => st._id.toString() === s._id.toString())
          )
          .map((s) => s.name),
      }))
      .filter((m) => m.matchScore > 10)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 20);

    res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get match score for a specific user
// @route   GET /api/matches/:userId
// @access  Private
export const getMatchScore = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user._id)
      .populate("skillsToTeach")
      .populate("skillsToLearn");

    const targetUser = await User.findById(req.params.userId)
      .populate("skillsToTeach", "name category")
      .populate("skillsToLearn", "name category");

    if (!targetUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const matchScore = calculateMatchScore(currentUser, targetUser);

    const teachMatches = currentUser.skillsToTeach
      .filter((s) => targetUser.skillsToLearn.some((sl) => sl._id.toString() === s._id.toString()))
      .map((s) => s.name);

    const learnMatches = currentUser.skillsToLearn
      .filter((s) => targetUser.skillsToTeach.some((st) => st._id.toString() === s._id.toString()))
      .map((s) => s.name);

    res.status(200).json({
      success: true,
      matchScore,
      teachMatches,
      learnMatches,
      breakdown: {
        skillMatch: Math.round(WEIGHTS.skillMatch * 100),
        learningMatch: Math.round(WEIGHTS.learningMatch * 100),
        availability: Math.round(WEIGHTS.availability * 100),
        rating: Math.round(WEIGHTS.rating * 100),
        language: Math.round(WEIGHTS.language * 100),
      },
    });
  } catch (error) {
    next(error);
  }
};
