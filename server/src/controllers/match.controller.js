import mongoose from "mongoose";
import User from "../models/User.js";

// Matching algorithm weights
export const WEIGHTS = {
  skillMatch: 0.40,
  learningMatch: 0.30,
  availability: 0.15,
  rating: 0.10,
  language: 0.05,
};

/**
 * Builds the reusable MongoDB Aggregation Pipeline for weighted candidate scoring.
 * Executes filtering, set intersection, score calculation, sorting, and pagination
 * directly on the database engine.
 *
 * @param {Object} currentUser
 * @param {Object} options - { targetUserId, page, limit }
 */
export const buildMatchAggregationPipeline = (currentUser, options = {}) => {
  const { targetUserId = null, page = 1, limit = 20 } = options;
  const skip = (page - 1) * limit;

  const currentUserId = new mongoose.Types.ObjectId(currentUser._id);
  const myTeachIds = (currentUser.skillsToTeach || []).map(
    (s) => new mongoose.Types.ObjectId(s._id || s)
  );
  const myLearnIds = (currentUser.skillsToLearn || []).map(
    (s) => new mongoose.Types.ObjectId(s._id || s)
  );
  const myDays = (currentUser.availability || []).map((a) => a.day);
  const myLanguages = currentUser.languages || [];

  // Stage 1: $match - indexed filtering
  let initialMatch = {
    isActive: true,
    isBanned: false,
  };

  if (targetUserId) {
    initialMatch._id = new mongoose.Types.ObjectId(targetUserId);
  } else {
    initialMatch._id = { $ne: currentUserId };
    // Filter candidates who either teach what current user wants to learn,
    // or want to learn what current user teaches.
    const orFilters = [];
    if (myLearnIds.length > 0) {
      orFilters.push({ skillsToTeach: { $in: myLearnIds } });
    }
    if (myTeachIds.length > 0) {
      orFilters.push({ skillsToLearn: { $in: myTeachIds } });
    }
    if (orFilters.length > 0) {
      initialMatch.$or = orFilters;
    }
  }

  const pipeline = [
    { $match: initialMatch },

    // Stage 2: $addFields with $setIntersection directly in MongoDB
    {
      $addFields: {
        teachOverlap: {
          $setIntersection: [{ $ifNull: ["$skillsToLearn", []] }, myTeachIds],
        },
        learnOverlap: {
          $setIntersection: [{ $ifNull: ["$skillsToTeach", []] }, myLearnIds],
        },
        dayOverlap: {
          $setIntersection: [{ $ifNull: ["$availability.day", []] }, myDays],
        },
        langOverlap: {
          $setIntersection: [{ $ifNull: ["$languages", []] }, myLanguages],
        },
        candidateLearnCount: { $size: { $ifNull: ["$skillsToLearn", []] } },
      },
    },

    // Stage 3: Calculate overlap array sizes
    {
      $addFields: {
        teachMatchCount: { $size: "$teachOverlap" },
        learnMatchCount: { $size: "$learnOverlap" },
        availOverlapCount: { $size: "$dayOverlap" },
        langOverlapCount: { $size: "$langOverlap" },
      },
    },

    // Stage 4: Calculate weighted scores according to system formula
    {
      $addFields: {
        // 40% teach score: what I teach matches what they want to learn
        teachScore: {
          $cond: [
            { $gt: ["$candidateLearnCount", 0] },
            {
              $multiply: [
                { $divide: ["$teachMatchCount", "$candidateLearnCount"] },
                WEIGHTS.skillMatch * 100,
              ],
            },
            0,
          ],
        },
        // 30% learn score: what I want to learn matches what they teach
        learnScore: {
          $cond: [
            { $gt: [myLearnIds.length, 0] },
            {
              $multiply: [
                { $divide: ["$learnMatchCount", myLearnIds.length] },
                WEIGHTS.learningMatch * 100,
              ],
            },
            0,
          ],
        },
        // 15% availability score: overlap in scheduled weekdays
        availScore: {
          $cond: [
            { $gt: [myDays.length, 0] },
            {
              $multiply: [
                { $divide: ["$availOverlapCount", myDays.length] },
                WEIGHTS.availability * 100,
              ],
            },
            0,
          ],
        },
        // 10% rating score (normalized 0-5)
        ratingScore: {
          $multiply: [
            { $divide: [{ $ifNull: ["$rating", 0] }, 5] },
            WEIGHTS.rating * 100,
          ],
        },
        // 5% language score
        langScore: {
          $cond: [
            { $gt: [myLanguages.length, 0] },
            {
              $multiply: [
                { $divide: ["$langOverlapCount", myLanguages.length] },
                WEIGHTS.language * 100,
              ],
            },
            2.5, // neutral 50% if user has no languages listed
          ],
        },
      },
    },

    // Stage 5: Compute final rounded match score (capped at 100)
    {
      $addFields: {
        matchScore: {
          $round: [
            {
              $min: [
                100,
                {
                  $add: [
                    "$teachScore",
                    "$learnScore",
                    "$availScore",
                    "$ratingScore",
                    "$langScore",
                  ],
                },
              ],
            },
            0,
          ],
        },
      },
    },
  ];

  // If this is for batch feed, filter out scores <= 10, sort, and paginate with facet
  if (!targetUserId) {
    pipeline.push(
      { $match: { matchScore: { $gte: 10 } } },
      {
        $sort: {
          matchScore: -1,
          rating: -1,
          totalRatings: -1,
        },
      },
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: "skills",
                localField: "skillsToTeach",
                foreignField: "_id",
                as: "skillsToTeach",
              },
            },
            {
              $lookup: {
                from: "skills",
                localField: "skillsToLearn",
                foreignField: "_id",
                as: "skillsToLearn",
              },
            },
            {
              $lookup: {
                from: "skills",
                localField: "teachOverlap",
                foreignField: "_id",
                as: "teachMatchSkills",
              },
            },
            {
              $lookup: {
                from: "skills",
                localField: "learnOverlap",
                foreignField: "_id",
                as: "learnMatchSkills",
              },
            },
            {
              $project: {
                password: 0,
                resetPasswordToken: 0,
                resetPasswordExpire: 0,
                __v: 0,
              },
            },
          ],
        },
      }
    );
  } else {
    // Single user target lookup
    pipeline.push(
      {
        $lookup: {
          from: "skills",
          localField: "skillsToTeach",
          foreignField: "_id",
          as: "skillsToTeach",
        },
      },
      {
        $lookup: {
          from: "skills",
          localField: "skillsToLearn",
          foreignField: "_id",
          as: "skillsToLearn",
        },
      },
      {
        $lookup: {
          from: "skills",
          localField: "teachOverlap",
          foreignField: "_id",
          as: "teachMatchSkills",
        },
      },
      {
        $lookup: {
          from: "skills",
          localField: "learnOverlap",
          foreignField: "_id",
          as: "learnMatchSkills",
        },
      },
      {
        $project: {
          password: 0,
          resetPasswordToken: 0,
          resetPasswordExpire: 0,
          __v: 0,
        },
      }
    );
  }

  return pipeline;
};

// @desc    Get matches for current user via high-performance MongoDB Aggregation Pipeline
// @route   GET /api/matches
// @access  Private
export const getMatches = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user._id).select(
      "skillsToTeach skillsToLearn availability languages"
    );

    if (!currentUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (
      (!currentUser.skillsToTeach || currentUser.skillsToTeach.length === 0) &&
      (!currentUser.skillsToLearn || currentUser.skillsToLearn.length === 0)
    ) {
      return res.status(200).json({
        success: true,
        message: "Add skills to teach and learn to find matches",
        count: 0,
        total: 0,
        page: 1,
        pages: 0,
        matches: [],
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const pipeline = buildMatchAggregationPipeline(currentUser, { page, limit });
    const aggregateResult = await User.aggregate(pipeline);

    const facet = aggregateResult[0] || { metadata: [], data: [] };
    const total = facet.metadata[0]?.total || 0;
    const candidates = facet.data || [];

    const matches = candidates.map((candidate) => ({
      user: {
        _id: candidate._id,
        name: candidate.name,
        email: candidate.email,
        avatar: candidate.avatar,
        bio: candidate.bio,
        location: candidate.location,
        experienceLevel: candidate.experienceLevel,
        rating: candidate.rating,
        totalRatings: candidate.totalRatings,
        totalSessions: candidate.totalSessions,
        languages: candidate.languages,
        availability: candidate.availability,
        skillsToTeach: candidate.skillsToTeach,
        skillsToLearn: candidate.skillsToLearn,
      },
      matchScore: candidate.matchScore,
      teachMatches: (candidate.teachMatchSkills || []).map((s) => s.name),
      learnMatches: (candidate.learnMatchSkills || []).map((s) => s.name),
      breakdown: {
        skillMatch: Math.round(candidate.teachScore || 0),
        learningMatch: Math.round(candidate.learnScore || 0),
        availability: Math.round(candidate.availScore || 0),
        rating: Math.round(candidate.ratingScore || 0),
        language: Math.round(candidate.langScore || 0),
      },
    }));

    res.status(200).json({
      success: true,
      count: matches.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      matches,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get match score for a specific user via database aggregation
// @route   GET /api/matches/:userId
// @access  Private
export const getMatchScore = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user._id).select(
      "skillsToTeach skillsToLearn availability languages"
    );

    if (!currentUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.userId)) {
      return res.status(400).json({ success: false, message: "Invalid user ID" });
    }

    const pipeline = buildMatchAggregationPipeline(currentUser, {
      targetUserId: req.params.userId,
    });

    const results = await User.aggregate(pipeline);

    if (!results || results.length === 0) {
      return res.status(404).json({ success: false, message: "User not found or inactive" });
    }

    const candidate = results[0];

    res.status(200).json({
      success: true,
      matchScore: candidate.matchScore,
      teachMatches: (candidate.teachMatchSkills || []).map((s) => s.name),
      learnMatches: (candidate.learnMatchSkills || []).map((s) => s.name),
      breakdown: {
        skillMatch: Math.round(candidate.teachScore || 0),
        learningMatch: Math.round(candidate.learnScore || 0),
        availability: Math.round(candidate.availScore || 0),
        rating: Math.round(candidate.ratingScore || 0),
        language: Math.round(candidate.langScore || 0),
      },
    });
  } catch (error) {
    next(error);
  }
};
