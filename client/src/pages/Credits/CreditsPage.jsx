import { Link } from "react-router-dom";
import {
  Star,
  Zap,
  ArrowRight,
  TrendingUp,
  Award,
  Clock,
  ShieldCheck,
  CheckCircle,
  HelpCircle,
} from "lucide-react";
import useAuthStore from "../../store/useAuthStore";

export default function CreditsPage() {
  const { user } = useAuthStore();
  const credits = user?.skillCredits ?? 3;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Banner Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-primary-600 to-purple-700 text-white p-8 sm:p-10 shadow-xl mb-10">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-80 h-80 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 rounded-full text-xs font-semibold backdrop-blur-md mb-4 text-amber-200">
              <Zap size={13} className="fill-amber-300 text-amber-300" />
              SkillSwap Economy
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Your Skill Credits
            </h1>
            <p className="mt-2 text-indigo-100 text-sm sm:text-base max-w-xl">
              Credits allow you to book 1-on-1 learning sessions with any teacher across the platform. Teach sessions to earn more credits!
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-center sm:min-w-[220px]">
            <span className="text-xs font-semibold text-indigo-200 uppercase tracking-wider block mb-1">
              Available Balance
            </span>
            <div className="flex items-center justify-center gap-2">
              <Star size={32} className="text-amber-300 fill-amber-300 animate-pulse" />
              <span className="text-5xl font-black font-display tracking-tight text-white">
                {credits}
              </span>
            </div>
            <span className="text-xs text-indigo-200 mt-2 block">
              Skill Credits
            </span>
          </div>
        </div>
      </div>

      {/* How it works 3-step grid */}
      <div className="mb-12">
        <h2 className="text-xl font-bold text-neutral-900 mb-6 flex items-center gap-2">
          <HelpCircle size={20} className="text-primary-600" />
          How The Credit System Works
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card p-6 border-l-4 border-l-emerald-500">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <TrendingUp size={20} />
            </div>
            <h3 className="font-bold text-base text-neutral-900 mb-2">
              1. Teach & Earn (+1)
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Accept session requests from learners. Once the session is completed and marked done, you receive +1 Skill Credit directly to your balance.
            </p>
          </div>

          <div className="card p-6 border-l-4 border-l-primary-500">
            <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center mb-4">
              <Clock size={20} />
            </div>
            <h3 className="font-bold text-base text-neutral-900 mb-2">
              2. Learn & Redeem (-1)
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              When you send a swap request to learn a skill from someone, 1 Skill Credit is held and transferred upon session confirmation.
            </p>
          </div>

          <div className="card p-6 border-l-4 border-l-amber-500">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <Award size={20} />
            </div>
            <h3 className="font-bold text-base text-neutral-900 mb-2">
              3. Starter Bonus (+3)
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Every newly registered member receives 3 free starter credits immediately so you can jump in and schedule your first lessons without delay.
            </p>
          </div>
        </div>
      </div>

      {/* Reputation Tiers */}
      <div className="card p-6 sm:p-8 mb-10">
        <h2 className="text-lg font-bold text-neutral-900 mb-2 flex items-center gap-2">
          <Award size={20} className="text-accent-500" />
          Community Reputation & Badges
        </h2>
        <p className="text-xs text-neutral-500 mb-6">
          High rating teachers receive priority discovery ranking and higher visibility on the Matches feed.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100">
            <div className="text-xs font-bold text-neutral-500 uppercase">Tier 1</div>
            <h4 className="font-bold text-sm text-neutral-900 mt-1">New Swapper</h4>
            <p className="text-xs text-neutral-500 mt-1">1–3 completed sessions</p>
            <div className="mt-3 inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-neutral-200 text-neutral-700">
              Bronze Badge
            </div>
          </div>

          <div className="p-4 rounded-xl bg-primary-50/50 border border-primary-100">
            <div className="text-xs font-bold text-primary-600 uppercase">Tier 2</div>
            <h4 className="font-bold text-sm text-neutral-900 mt-1">Active Mentor</h4>
            <p className="text-xs text-neutral-500 mt-1">4–10 completed sessions & 4.5+ rating</p>
            <div className="mt-3 inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-primary-100 text-primary-700">
              Silver Badge
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-100">
            <div className="text-xs font-bold text-amber-600 uppercase">Tier 3</div>
            <h4 className="font-bold text-sm text-neutral-900 mt-1">Master Swapper</h4>
            <p className="text-xs text-neutral-500 mt-1">10+ completed sessions & 4.8+ rating</p>
            <div className="mt-3 inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
              Gold Badge
            </div>
          </div>
        </div>
      </div>

      {/* Action CTA */}
      <div className="flex flex-col sm:flex-row items-center justify-between p-6 rounded-2xl bg-neutral-900 text-white gap-4">
        <div>
          <h3 className="font-bold text-base">Looking to earn more credits?</h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            Update your teaching skills and profile bio so others can easily find and request you.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Link to="/profile" className="btn-outline text-neutral-900 bg-white hover:bg-neutral-100 text-xs w-full sm:w-auto">
            Update Skills
          </Link>
          <Link to="/discover" className="btn-primary text-xs w-full sm:w-auto gap-1">
            Find Swaps <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
